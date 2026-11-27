use anchor_lang::prelude::*;

/// Lado de la celda en microgrados: 0,1° (~11 km de latitud).
pub const CELL: u32 = 100_000;
pub const MAX_LAT_E6: u32 = 180_000_000;
pub const MAX_LON_E6: u32 = 360_000_000;
/// Celdas por fila: 360° / 0,1°.
pub const CELLS_PER_ROW: u32 = MAX_LON_E6 / CELL;
pub const QUORUM: u8 = 2;
pub const MAX_URI_LEN: usize = 96;
/// (latE6, lonE6, salt) cifrado con nacl.box: ~71 bytes; se deja margen.
pub const MAX_CIPHERTEXT_LEN: usize = 96;

pub const SEED_CONFIG: &[u8] = b"config";
pub const SEED_VALIDATOR: &[u8] = b"validator";
pub const SEED_FINDING: &[u8] = b"finding";
pub const SEED_VALIDATION: &[u8] = b"validation";
pub const SEED_BADGE: &[u8] = b"badge";
pub const SEED_ACCESS: &[u8] = b"access";

#[account]
#[derive(InitSpace)]
pub struct Config {
    pub admin: Pubkey,
    pub finding_count: u64,
    pub bump: u8,
}

#[account]
#[derive(InitSpace)]
pub struct Validator {
    pub authority: Pubkey,
    pub active: bool,
    pub bump: u8,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq, InitSpace, Debug)]
pub enum FindingStatus {
    Pending,
    Verified,
    Rejected,
}

#[account]
#[derive(InitSpace)]
pub struct Finding {
    pub id: u64,
    pub finder: Pubkey,
    /// Especie propuesta (catálogo fuera de la cadena).
    pub species_id: u32,
    /// Calculado por el programa desde los bordes; nunca lo envía el usuario.
    pub cell_id: u32,
    pub cell_lat_min: u32,
    pub cell_lon_min: u32,
    /// Poseidon(latE6, lonE6, salt). El punto exacto no está en la cadena.
    pub commitment: [u8; 32],
    /// SHA-256 de la foto (sin EXIF) guardada fuera de la cadena.
    pub photo_hash: [u8; 32],
    #[max_len(MAX_URI_LEN)]
    pub photo_uri: String,
    pub created_at: i64,
    pub status: FindingStatus,
    pub approvals: u8,
    pub rejections: u8,
    pub bump: u8,
}

#[account]
#[derive(InitSpace)]
pub struct Validation {
    pub finding: Pubkey,
    pub validator: Pubkey,
    pub approve: bool,
    pub at: i64,
    pub bump: u8,
}

/// Insignia no transferible: no existe ninguna instrucción que cambie su dueño.
#[account]
#[derive(InitSpace)]
pub struct Badge {
    pub owner: Pubkey,
    pub species_id: u32,
    pub finding: Pubkey,
    pub earned_at: i64,
    pub bump: u8,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq, InitSpace, Debug)]
pub enum AccessStatus {
    Pending,
    Approved,
    Denied,
}

#[account]
#[derive(InitSpace)]
pub struct AccessRequest {
    pub finding: Pubkey,
    pub researcher: Pubkey,
    /// Clave pública x25519 del investigador, generada en su teléfono.
    pub enc_pubkey: [u8; 32],
    #[max_len(MAX_URI_LEN)]
    pub reason_uri: String,
    pub status: AccessStatus,
    /// Entrega cifrada (nacl.box): solo se llena al aprobar.
    pub eph_pubkey: [u8; 32],
    pub nonce: [u8; 24],
    #[max_len(MAX_CIPHERTEXT_LEN)]
    pub ciphertext: Vec<u8>,
    pub requested_at: i64,
    pub resolved_at: i64,
    pub bump: u8,
}
