//! Verificación on-chain de la prueba Groth16 del circuito InCell.
//!
//! Formato de la prueba (256 bytes, big-endian), tal como la arma el cliente
//! desde snarkjs:
//!   A (64)  = x || y, SIN negar: el programa la niega aquí.
//!   B (128) = x.c1 || x.c0 || y.c1 || y.c0
//!   C (64)  = x || y
//! Entradas públicas, en el orden del circuito: commitment, cellLatMin, cellLonMin.
use crate::error::MicomarError;
use crate::verifying_key::VERIFYINGKEY;
use anchor_lang::prelude::*;
use groth16_solana::groth16::{is_less_than_bn254_field_size_be, negate_g1_be, Groth16Verifier};

pub fn u32_be32(x: u32) -> [u8; 32] {
    let mut out = [0u8; 32];
    out[28..].copy_from_slice(&x.to_be_bytes());
    out
}

pub fn verify_in_cell(proof: &[u8; 256], commitment: &[u8; 32], cell_lat_min: u32, cell_lon_min: u32) -> Result<()> {
    require!(is_less_than_bn254_field_size_be(commitment), MicomarError::InvalidCommitment);

    let a: [u8; 64] = proof[0..64].try_into().unwrap();
    let b: [u8; 128] = proof[64..192].try_into().unwrap();
    let c: [u8; 64] = proof[192..256].try_into().unwrap();
    let a_neg = negate_g1_be(&a);

    let inputs: [[u8; 32]; 3] = [*commitment, u32_be32(cell_lat_min), u32_be32(cell_lon_min)];
    let mut verifier = Groth16Verifier::new(&a_neg, &b, &c, &inputs, &VERIFYINGKEY)
        .map_err(|_| error!(MicomarError::InvalidProof))?;
    verifier.verify().map_err(|_| error!(MicomarError::InvalidProof))?;
    Ok(())
}
