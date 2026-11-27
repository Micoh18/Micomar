//! Micomar: mapa de hongos donde el punto exacto nunca sale del teléfono.
//!
//! Se publica solo la celda (~11 km) más una prueba Groth16 de que el punto
//! comprometido está dentro. La validación es por quórum de 2, las insignias son
//! no transferibles y el acceso al punto exacto queda en un registro público.
//!
//! Comisiones patrocinadas: cada instrucción que crea cuentas recibe un `payer`
//! separado del usuario, para que la app pague renta y comisión.
use anchor_lang::prelude::*;

pub mod error;
pub mod state;
pub mod verifying_key;
pub mod zk;

use error::MicomarError;
use state::*;

declare_id!("HkQ5qL5azW3qJxadqtmFq7Ub5TGvffchNUA2HrG6NvsA");

#[program]
pub mod micomar {
    use super::*;

    pub fn initialize(ctx: Context<Initialize>) -> Result<()> {
        let config = &mut ctx.accounts.config;
        config.admin = ctx.accounts.admin.key();
        config.finding_count = 0;
        config.bump = ctx.bumps.config;
        Ok(())
    }

    pub fn add_validator(ctx: Context<AddValidator>, authority: Pubkey) -> Result<()> {
        let v = &mut ctx.accounts.validator;
        v.authority = authority;
        v.active = true;
        v.bump = ctx.bumps.validator;
        emit!(ValidatorChanged { authority, active: true });
        Ok(())
    }

    pub fn set_validator_active(ctx: Context<SetValidatorActive>, active: bool) -> Result<()> {
        let v = &mut ctx.accounts.validator;
        v.active = active;
        emit!(ValidatorChanged { authority: v.authority, active });
        Ok(())
    }

    #[allow(clippy::too_many_arguments)]
    pub fn submit_finding(
        ctx: Context<SubmitFinding>,
        species_id: u32,
        cell_lat_min: u32,
        cell_lon_min: u32,
        commitment: [u8; 32],
        proof: [u8; 256],
        photo_hash: [u8; 32],
        photo_uri: String,
    ) -> Result<()> {
        require!(photo_uri.len() <= MAX_URI_LEN, MicomarError::UriTooLong);
        require!(
            cell_lat_min % CELL == 0 && cell_lat_min < MAX_LAT_E6 && cell_lon_min % CELL == 0 && cell_lon_min < MAX_LON_E6,
            MicomarError::InvalidCell
        );
        zk::verify_in_cell(&proof, &commitment, cell_lat_min, cell_lon_min)?;

        let config = &mut ctx.accounts.config;
        let finding = &mut ctx.accounts.finding;
        finding.id = config.finding_count;
        finding.finder = ctx.accounts.finder.key();
        finding.species_id = species_id;
        finding.cell_id = (cell_lat_min / CELL) * CELLS_PER_ROW + cell_lon_min / CELL;
        finding.cell_lat_min = cell_lat_min;
        finding.cell_lon_min = cell_lon_min;
        finding.commitment = commitment;
        finding.photo_hash = photo_hash;
        finding.photo_uri = photo_uri;
        finding.created_at = Clock::get()?.unix_timestamp;
        finding.status = FindingStatus::Pending;
        finding.approvals = 0;
        finding.rejections = 0;
        finding.bump = ctx.bumps.finding;
        config.finding_count = config.finding_count.checked_add(1).unwrap();

        emit!(FindingSubmitted {
            finding: finding.key(),
            id: finding.id,
            finder: finding.finder,
            species_id,
            cell_id: finding.cell_id,
        });
        Ok(())
    }

    pub fn validate_finding(ctx: Context<ValidateFinding>, approve: bool) -> Result<()> {
        let finding = &mut ctx.accounts.finding;
        require!(finding.status == FindingStatus::Pending, MicomarError::FindingNotPending);
        require!(ctx.accounts.validator.active, MicomarError::ValidatorInactive);
        require_keys_neq!(ctx.accounts.authority.key(), finding.finder, MicomarError::SelfValidation);

        let validation = &mut ctx.accounts.validation;
        validation.finding = finding.key();
        validation.validator = ctx.accounts.authority.key();
        validation.approve = approve;
        validation.at = Clock::get()?.unix_timestamp;
        validation.bump = ctx.bumps.validation;

        if approve {
            finding.approvals += 1;
            if finding.approvals >= QUORUM {
                finding.status = FindingStatus::Verified;
            }
        } else {
            finding.rejections += 1;
            if finding.rejections >= QUORUM {
                finding.status = FindingStatus::Rejected;
            }
        }
        emit!(FindingValidated {
            finding: finding.key(),
            validator: validation.validator,
            approve,
            status: finding.status,
        });
        Ok(())
    }

    /// Cualquiera puede reclamarla (la app la reclama por el hallador); el dueño
    /// siempre es quien encontró el hongo. Una por especie: si ya existe, falla.
    pub fn claim_badge(ctx: Context<ClaimBadge>) -> Result<()> {
        let finding = &ctx.accounts.finding;
        require!(finding.status == FindingStatus::Verified, MicomarError::FindingNotVerified);
        let badge = &mut ctx.accounts.badge;
        badge.owner = finding.finder;
        badge.species_id = finding.species_id;
        badge.finding = finding.key();
        badge.earned_at = Clock::get()?.unix_timestamp;
        badge.bump = ctx.bumps.badge;
        emit!(BadgeEarned { owner: badge.owner, species_id: badge.species_id, finding: badge.finding });
        Ok(())
    }

    pub fn request_access(ctx: Context<RequestAccess>, enc_pubkey: [u8; 32], reason_uri: String) -> Result<()> {
        require!(reason_uri.len() <= MAX_URI_LEN, MicomarError::UriTooLong);
        let finding = &ctx.accounts.finding;
        require!(finding.status == FindingStatus::Verified, MicomarError::FindingNotVerified);
        require_keys_neq!(ctx.accounts.researcher.key(), finding.finder, MicomarError::SelfAccessRequest);

        let req = &mut ctx.accounts.access_request;
        req.finding = finding.key();
        req.researcher = ctx.accounts.researcher.key();
        req.enc_pubkey = enc_pubkey;
        req.reason_uri = reason_uri;
        req.status = AccessStatus::Pending;
        req.eph_pubkey = [0; 32];
        req.nonce = [0; 24];
        req.ciphertext = Vec::new();
        req.requested_at = Clock::get()?.unix_timestamp;
        req.resolved_at = 0;
        req.bump = ctx.bumps.access_request;
        emit!(AccessRequested { finding: req.finding, researcher: req.researcher });
        Ok(())
    }

    /// Aprobar publica (latE6, lonE6, salt) cifrado para la clave del investigador.
    /// Él lo descifra y comprueba Poseidon(...) == commitment: no necesita confiar.
    pub fn resolve_access(
        ctx: Context<ResolveAccess>,
        approve: bool,
        eph_pubkey: [u8; 32],
        nonce: [u8; 24],
        ciphertext: Vec<u8>,
    ) -> Result<()> {
        let req = &mut ctx.accounts.access_request;
        require!(req.status == AccessStatus::Pending, MicomarError::RequestNotPending);
        if approve {
            require!(!ciphertext.is_empty() && ciphertext.len() <= MAX_CIPHERTEXT_LEN, MicomarError::InvalidDelivery);
            req.status = AccessStatus::Approved;
            req.eph_pubkey = eph_pubkey;
            req.nonce = nonce;
            req.ciphertext = ciphertext;
        } else {
            req.status = AccessStatus::Denied;
        }
        req.resolved_at = Clock::get()?.unix_timestamp;
        emit!(AccessResolved { finding: req.finding, researcher: req.researcher, approved: approve });
        Ok(())
    }
}

// ───────────────────────────────────────────────────────────── cuentas

#[derive(Accounts)]
pub struct Initialize<'info> {
    #[account(init, payer = admin, space = 8 + Config::INIT_SPACE, seeds = [SEED_CONFIG], bump)]
    pub config: Account<'info, Config>,
    #[account(mut)]
    pub admin: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
#[instruction(authority: Pubkey)]
pub struct AddValidator<'info> {
    #[account(seeds = [SEED_CONFIG], bump = config.bump, has_one = admin @ MicomarError::NotAdmin)]
    pub config: Account<'info, Config>,
    #[account(init, payer = admin, space = 8 + Validator::INIT_SPACE, seeds = [SEED_VALIDATOR, authority.as_ref()], bump)]
    pub validator: Account<'info, Validator>,
    #[account(mut)]
    pub admin: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct SetValidatorActive<'info> {
    #[account(seeds = [SEED_CONFIG], bump = config.bump, has_one = admin @ MicomarError::NotAdmin)]
    pub config: Account<'info, Config>,
    #[account(mut, seeds = [SEED_VALIDATOR, validator.authority.as_ref()], bump = validator.bump)]
    pub validator: Account<'info, Validator>,
    pub admin: Signer<'info>,
}

#[derive(Accounts)]
pub struct SubmitFinding<'info> {
    #[account(mut, seeds = [SEED_CONFIG], bump = config.bump)]
    pub config: Account<'info, Config>,
    #[account(
        init,
        payer = payer,
        space = 8 + Finding::INIT_SPACE,
        seeds = [SEED_FINDING, config.finding_count.to_le_bytes().as_ref()],
        bump
    )]
    pub finding: Account<'info, Finding>,
    pub finder: Signer<'info>,
    #[account(mut)]
    pub payer: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct ValidateFinding<'info> {
    #[account(mut, seeds = [SEED_FINDING, finding.id.to_le_bytes().as_ref()], bump = finding.bump)]
    pub finding: Account<'info, Finding>,
    #[account(seeds = [SEED_VALIDATOR, authority.key().as_ref()], bump = validator.bump)]
    pub validator: Account<'info, Validator>,
    #[account(
        init,
        payer = payer,
        space = 8 + Validation::INIT_SPACE,
        seeds = [SEED_VALIDATION, finding.key().as_ref(), authority.key().as_ref()],
        bump
    )]
    pub validation: Account<'info, Validation>,
    pub authority: Signer<'info>,
    #[account(mut)]
    pub payer: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct ClaimBadge<'info> {
    #[account(seeds = [SEED_FINDING, finding.id.to_le_bytes().as_ref()], bump = finding.bump)]
    pub finding: Account<'info, Finding>,
    #[account(
        init,
        payer = payer,
        space = 8 + Badge::INIT_SPACE,
        seeds = [SEED_BADGE, finding.finder.as_ref(), finding.species_id.to_le_bytes().as_ref()],
        bump
    )]
    pub badge: Account<'info, Badge>,
    #[account(mut)]
    pub payer: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct RequestAccess<'info> {
    #[account(seeds = [SEED_FINDING, finding.id.to_le_bytes().as_ref()], bump = finding.bump)]
    pub finding: Account<'info, Finding>,
    #[account(
        init,
        payer = payer,
        space = 8 + AccessRequest::INIT_SPACE,
        seeds = [SEED_ACCESS, finding.key().as_ref(), researcher.key().as_ref()],
        bump
    )]
    pub access_request: Account<'info, AccessRequest>,
    pub researcher: Signer<'info>,
    #[account(mut)]
    pub payer: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct ResolveAccess<'info> {
    #[account(seeds = [SEED_FINDING, finding.id.to_le_bytes().as_ref()], bump = finding.bump, has_one = finder @ MicomarError::NotFinder)]
    pub finding: Account<'info, Finding>,
    #[account(
        mut,
        seeds = [SEED_ACCESS, finding.key().as_ref(), access_request.researcher.as_ref()],
        bump = access_request.bump,
        has_one = finding
    )]
    pub access_request: Account<'info, AccessRequest>,
    pub finder: Signer<'info>,
}

// ───────────────────────────────────────────────────────────── eventos

#[event]
pub struct ValidatorChanged {
    pub authority: Pubkey,
    pub active: bool,
}

#[event]
pub struct FindingSubmitted {
    pub finding: Pubkey,
    pub id: u64,
    pub finder: Pubkey,
    pub species_id: u32,
    pub cell_id: u32,
}

#[event]
pub struct FindingValidated {
    pub finding: Pubkey,
    pub validator: Pubkey,
    pub approve: bool,
    pub status: FindingStatus,
}

#[event]
pub struct BadgeEarned {
    pub owner: Pubkey,
    pub species_id: u32,
    pub finding: Pubkey,
}

#[event]
pub struct AccessRequested {
    pub finding: Pubkey,
    pub researcher: Pubkey,
}

#[event]
pub struct AccessResolved {
    pub finding: Pubkey,
    pub researcher: Pubkey,
    pub approved: bool,
}
