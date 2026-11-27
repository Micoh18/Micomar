use anchor_lang::prelude::*;

#[error_code]
pub enum MicomarError {
    #[msg("Solo el administrador puede hacer esto")]
    NotAdmin,
    #[msg("Los bordes de la celda no son válidos")]
    InvalidCell,
    #[msg("El compromiso no es un elemento válido del campo BN254")]
    InvalidCommitment,
    #[msg("La prueba de zona no es válida")]
    InvalidProof,
    #[msg("La URI es demasiado larga")]
    UriTooLong,
    #[msg("El validador no está activo")]
    ValidatorInactive,
    #[msg("No puedes validar tu propio hallazgo")]
    SelfValidation,
    #[msg("El hallazgo ya no está pendiente")]
    FindingNotPending,
    #[msg("El hallazgo no está verificado")]
    FindingNotVerified,
    #[msg("No puedes pedir acceso a tu propio hallazgo")]
    SelfAccessRequest,
    #[msg("Solo quien encontró el hongo puede responder")]
    NotFinder,
    #[msg("La solicitud ya fue respondida")]
    RequestNotPending,
    #[msg("La entrega cifrada no es válida")]
    InvalidDelivery,
}
