//! Uso (desde la raíz del repo): cargo run --manifest-path tools/vkgen/Cargo.toml
//!
//! Lee zk/verification_key.json y zk/in_cell_final.zkey y escribe
//! programs/micomar/src/verifying_key.rs. La fase 2 tiene una contribución
//! (delta != gamma), por eso se declara como SetupKind::Production; el README
//! y zk/SETUP.md dejan explícito que es una ceremonia de desarrollo.
use groth16_solana::vk::circom::generate_vk_file;
use groth16_solana::vk::setup::{ProvingKeySource, SetupKind};
use std::path::Path;

fn main() {
    generate_vk_file(
        "zk/verification_key.json",
        "programs/micomar/src",
        "verifying_key.rs",
        SetupKind::Production,
        ProvingKeySource::File(Path::new("zk/in_cell_final.zkey")),
    )
    .expect("no se pudo generar verifying_key.rs");
    println!("programs/micomar/src/verifying_key.rs generado");
}
