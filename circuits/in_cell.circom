pragma circom 2.1.6;

include "circomlib/circuits/poseidon.circom";
include "circomlib/circuits/bitify.circom";
include "circomlib/circuits/comparators.circom";

// Prueba que un punto (lat, lon) comprometido con Poseidon está dentro de una
// celda cuadrada de lado CELL (en microgrados), sin revelar el punto.
//
// Codificación (ver docs y arquitectura):
//   latE6 = round((lat + 90) * 1e6)   en [0, 180_000_000]
//   lonE6 = round((lon + 180) * 1e6)  en [0, 360_000_000]
//   commitment = Poseidon(latE6, lonE6, salt)
//
// Entradas públicas, en este orden: commitment, cellLatMin, cellLonMin.
// El programa on-chain valida además que los bordes sean múltiplos de CELL y
// estén en rango, y calcula el cellId a partir de ellos.
template InCell(CELL) {
    signal input lat;
    signal input lon;
    signal input salt;
    signal input commitment;
    signal input cellLatMin;
    signal input cellLonMin;

    component h = Poseidon(3);
    h.inputs[0] <== lat;
    h.inputs[1] <== lon;
    h.inputs[2] <== salt;
    commitment === h.out;

    // 0 <= lat - cellLatMin < CELL
    // Num2Bits(20) fuerza una diferencia no negativa de 20 bits (sin wrap del campo);
    // 2^20 > 1_000_000, así que el mismo circuito sirve para celdas de 1°.
    signal dLat <== lat - cellLatMin;
    component bLat = Num2Bits(20);
    bLat.in <== dLat;
    component ltLat = LessThan(20);
    ltLat.in[0] <== dLat;
    ltLat.in[1] <== CELL;
    ltLat.out === 1;

    // 0 <= lon - cellLonMin < CELL
    signal dLon <== lon - cellLonMin;
    component bLon = Num2Bits(20);
    bLon.in <== dLon;
    component ltLon = LessThan(20);
    ltLon.in[0] <== dLon;
    ltLon.in[1] <== CELL;
    ltLon.out === 1;
}

component main {public [commitment, cellLatMin, cellLonMin]} = InCell(100000);
