//! Pruebas de punta a punta con LiteSVM usando una prueba Groth16 real generada
//! por snarkjs (zk/fixture.json). Requiere `anchor build` antes (usa target/deploy/micomar.so).
use {
    anchor_lang::{
        solana_program::{instruction::Instruction, pubkey::Pubkey, system_program},
        AccountDeserialize, InstructionData, ToAccountMetas,
    },
    litesvm::LiteSVM,
    micomar::state::*,
    serde_json::Value,
    solana_compute_budget_interface::ComputeBudgetInstruction,
    solana_keypair::Keypair,
    solana_message::{Message, VersionedMessage},
    solana_signer::Signer,
    solana_transaction::versioned::VersionedTransaction,
};

const FIXTURE: &str = include_str!("../../../zk/fixture.json");

struct Fx {
    commitment: [u8; 32],
    proof: [u8; 256],
    cell_lat_min: u32,
    cell_lon_min: u32,
    cell_id: u32,
}

fn fixture() -> Fx {
    let v: Value = serde_json::from_str(FIXTURE).unwrap();
    let proof: [u8; 256] = hex::decode(v["proofBytesHex"].as_str().unwrap()).unwrap().try_into().unwrap();
    let commitment: [u8; 32] = hex::decode(v["publicInputsHex"][0].as_str().unwrap()).unwrap().try_into().unwrap();
    Fx {
        commitment,
        proof,
        cell_lat_min: v["cellLatMin"].as_u64().unwrap() as u32,
        cell_lon_min: v["cellLonMin"].as_u64().unwrap() as u32,
        cell_id: v["cellId"].as_u64().unwrap() as u32,
    }
}

fn pda(seeds: &[&[u8]]) -> Pubkey {
    Pubkey::find_program_address(seeds, &micomar::id()).0
}

fn send(svm: &mut LiteSVM, ixs: Vec<Instruction>, payer: &Keypair, extra: &[&Keypair]) -> Result<(), String> {
    let mut all = vec![ComputeBudgetInstruction::set_compute_unit_limit(400_000)];
    all.extend(ixs);
    let msg = Message::new_with_blockhash(&all, Some(&payer.pubkey()), &svm.latest_blockhash());
    let mut signers: Vec<&Keypair> = vec![payer];
    signers.extend_from_slice(extra);
    let tx = VersionedTransaction::try_new(VersionedMessage::Legacy(msg), &signers).unwrap();
    let res = svm.send_transaction(tx).map(|_| ()).map_err(|e| format!("{:?}", e.err));
    svm.expire_blockhash();
    res
}

fn read<T: AccountDeserialize>(svm: &LiteSVM, key: &Pubkey) -> T {
    let acc = svm.get_account(key).expect("cuenta inexistente");
    T::try_deserialize(&mut acc.data.as_slice()).unwrap()
}

struct Env {
    svm: LiteSVM,
    admin: Keypair,
    config: Pubkey,
}

fn setup() -> Env {
    let mut svm = LiteSVM::new();
    svm.add_program(micomar::id(), include_bytes!("../../../target/deploy/micomar.so")).unwrap();
    let admin = Keypair::new();
    svm.airdrop(&admin.pubkey(), 10_000_000_000).unwrap();
    let config = pda(&[SEED_CONFIG]);
    let ix = Instruction::new_with_bytes(
        micomar::id(),
        &micomar::instruction::Initialize {}.data(),
        micomar::accounts::Initialize { config, admin: admin.pubkey(), system_program: system_program::ID }.to_account_metas(None),
    );
    send(&mut svm, vec![ix], &admin, &[]).unwrap();
    Env { svm, admin, config }
}

fn add_validator(env: &mut Env, who: &Pubkey) {
    let validator = pda(&[SEED_VALIDATOR, who.as_ref()]);
    let ix = Instruction::new_with_bytes(
        micomar::id(),
        &micomar::instruction::AddValidator { authority: *who }.data(),
        micomar::accounts::AddValidator {
            config: env.config,
            validator,
            admin: env.admin.pubkey(),
            system_program: system_program::ID,
        }
        .to_account_metas(None),
    );
    let admin = env.admin.insecure_clone();
    send(&mut env.svm, vec![ix], &admin, &[]).unwrap();
}

fn submit(env: &mut Env, finder: &Keypair, proof: [u8; 256], commitment: [u8; 32], lat: u32, lon: u32) -> Result<Pubkey, String> {
    let cfg: Config = read(&env.svm, &env.config);
    let finding = pda(&[SEED_FINDING, &cfg.finding_count.to_le_bytes()]);
    let ix = Instruction::new_with_bytes(
        micomar::id(),
        &micomar::instruction::SubmitFinding {
            species_id: 1,
            cell_lat_min: lat,
            cell_lon_min: lon,
            commitment,
            proof,
            photo_hash: [7; 32],
            photo_uri: "ilustracion:diguene".to_string(),
        }
        .data(),
        micomar::accounts::SubmitFinding {
            config: env.config,
            finding,
            finder: finder.pubkey(),
            payer: env.admin.pubkey(),
            system_program: system_program::ID,
        }
        .to_account_metas(None),
    );
    let admin = env.admin.insecure_clone();
    send(&mut env.svm, vec![ix], &admin, &[finder]).map(|_| finding)
}

fn validate(env: &mut Env, finding: Pubkey, who: &Keypair, approve: bool) -> Result<(), String> {
    let ix = Instruction::new_with_bytes(
        micomar::id(),
        &micomar::instruction::ValidateFinding { approve }.data(),
        micomar::accounts::ValidateFinding {
            finding,
            validator: pda(&[SEED_VALIDATOR, who.pubkey().as_ref()]),
            validation: pda(&[SEED_VALIDATION, finding.as_ref(), who.pubkey().as_ref()]),
            authority: who.pubkey(),
            payer: env.admin.pubkey(),
            system_program: system_program::ID,
        }
        .to_account_metas(None),
    );
    let admin = env.admin.insecure_clone();
    send(&mut env.svm, vec![ix], &admin, &[who])
}

#[test]
fn flujo_completo_con_prueba_real() {
    let fx = fixture();
    let mut env = setup();
    let (finder, v1, v2, researcher) = (Keypair::new(), Keypair::new(), Keypair::new(), Keypair::new());
    add_validator(&mut env, &v1.pubkey());
    add_validator(&mut env, &v2.pubkey());

    // El hallador no necesita SOL: el admin paga renta y comisión.
    let finding = submit(&mut env, &finder, fx.proof, fx.commitment, fx.cell_lat_min, fx.cell_lon_min).expect("submit con prueba real");
    let f: Finding = read(&env.svm, &finding);
    assert_eq!(f.cell_id, fx.cell_id);
    assert_eq!(f.status, FindingStatus::Pending);
    assert_eq!(f.finder, finder.pubkey());

    validate(&mut env, finding, &v1, true).unwrap();
    assert!(validate(&mut env, finding, &v1, true).is_err(), "no puede votar dos veces");
    validate(&mut env, finding, &v2, true).unwrap();
    let f: Finding = read(&env.svm, &finding);
    assert_eq!(f.status, FindingStatus::Verified);

    // Insignia: una por especie y dueño.
    let badge = pda(&[SEED_BADGE, finder.pubkey().as_ref(), &1u32.to_le_bytes()]);
    let claim = Instruction::new_with_bytes(
        micomar::id(),
        &micomar::instruction::ClaimBadge {}.data(),
        micomar::accounts::ClaimBadge { finding, badge, payer: env.admin.pubkey(), system_program: system_program::ID }.to_account_metas(None),
    );
    let admin = env.admin.insecure_clone();
    send(&mut env.svm, vec![claim.clone()], &admin, &[]).unwrap();
    assert!(send(&mut env.svm, vec![claim], &admin, &[]).is_err(), "la insignia no se repite");
    let b: Badge = read(&env.svm, &badge);
    assert_eq!(b.owner, finder.pubkey());

    // Solicitud y entrega cifrada.
    let access = pda(&[SEED_ACCESS, finding.as_ref(), researcher.pubkey().as_ref()]);
    let req = Instruction::new_with_bytes(
        micomar::id(),
        &micomar::instruction::RequestAccess { enc_pubkey: [9; 32], reason_uri: "motivo:estudio-cyttaria".into() }.data(),
        micomar::accounts::RequestAccess {
            finding,
            access_request: access,
            researcher: researcher.pubkey(),
            payer: env.admin.pubkey(),
            system_program: system_program::ID,
        }
        .to_account_metas(None),
    );
    send(&mut env.svm, vec![req], &admin, &[&researcher]).unwrap();

    let resolve = |signer: &Pubkey| {
        Instruction::new_with_bytes(
            micomar::id(),
            &micomar::instruction::ResolveAccess { approve: true, eph_pubkey: [3; 32], nonce: [4; 24], ciphertext: vec![5; 71] }.data(),
            micomar::accounts::ResolveAccess { finding, access_request: access, finder: *signer }.to_account_metas(None),
        )
    };
    assert!(send(&mut env.svm, vec![resolve(&researcher.pubkey())], &admin, &[&researcher]).is_err(), "solo el hallador responde");
    send(&mut env.svm, vec![resolve(&finder.pubkey())], &admin, &[&finder]).unwrap();
    let r: AccessRequest = read(&env.svm, &access);
    assert_eq!(r.status, AccessStatus::Approved);
    assert_eq!(r.ciphertext.len(), 71);
}

#[test]
fn rechaza_prueba_alterada() {
    let fx = fixture();
    let mut env = setup();
    let finder = Keypair::new();
    let mut bad = fx.proof;
    bad[200] ^= 0x01; // altera C
    assert!(submit(&mut env, &finder, bad, fx.commitment, fx.cell_lat_min, fx.cell_lon_min).is_err());
}

#[test]
fn rechaza_celda_que_no_corresponde() {
    let fx = fixture();
    let mut env = setup();
    let finder = Keypair::new();
    // La prueba es válida, pero para otra celda: el programa la rechaza.
    assert!(submit(&mut env, &finder, fx.proof, fx.commitment, fx.cell_lat_min + CELL, fx.cell_lon_min).is_err());
    // Bordes que no son múltiplo de la celda.
    assert!(submit(&mut env, &finder, fx.proof, fx.commitment, fx.cell_lat_min + 1, fx.cell_lon_min).is_err());
}

#[test]
fn rechaza_compromiso_cambiado() {
    let fx = fixture();
    let mut env = setup();
    let finder = Keypair::new();
    let mut c = fx.commitment;
    c[31] ^= 0x01;
    assert!(submit(&mut env, &finder, fx.proof, c, fx.cell_lat_min, fx.cell_lon_min).is_err());
}

#[test]
fn hallador_no_valida_su_propio_hallazgo() {
    let fx = fixture();
    let mut env = setup();
    let finder = Keypair::new();
    add_validator(&mut env, &finder.pubkey());
    let finding = submit(&mut env, &finder, fx.proof, fx.commitment, fx.cell_lat_min, fx.cell_lon_min).unwrap();
    assert!(validate(&mut env, finding, &finder, true).is_err());
}
