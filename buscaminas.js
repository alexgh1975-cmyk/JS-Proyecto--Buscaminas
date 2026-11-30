const selectDificultad = document.getElementById("dificultad");
const inputFilas = document.getElementById("filas");
const inputColumnas = document.getElementById("columnas");
const inputMinas = document.getElementById("minas");
const btnIniciar = document.getElementById("btn-iniciar");

const spanMinas = document.getElementById("contador-minas");
const spanTiempo = document.getElementById("tiempo");
const spanMejorTiempo = document.getElementById("mejor-tiempo");
const pMensaje = document.getElementById("mensaje");
const contenedorTablero = document.getElementById("tablero");

let filas = 8;
let columnas = 8;
let totalMinas = 10;
let tablero = [];
let juegoTerminado = false;
let primerClic = true;
let banderasColocadas = 0;
let celdasReveladas = 0;

let segundos = 0;
let temporizador = null;

selectDificultad.addEventListener("change", () => {
  const nivel = selectDificultad.value;
  if (nivel === "facil") {
    inputFilas.value = 8;
    inputColumnas.value = 8;
    inputMinas.value = 10;
  } else if (nivel === "medio") {
    inputFilas.value = 12;
    inputColumnas.value = 12;
    inputMinas.value = 20;
  } else if (nivel === "dificil") {
    inputFilas.value = 16;
    inputColumnas.value = 16;
    inputMinas.value = 40;
  }
});

[inputFilas, inputColumnas, inputMinas].forEach((input) => {
  input.addEventListener("input", () => {
    selectDificultad.value = "personalizado";
  });
});

btnIniciar.addEventListener("click", iniciarJuego);

function iniciarJuego() {
  filas = parseInt(inputFilas.value);
  columnas = parseInt(inputColumnas.value);
  totalMinas = parseInt(inputMinas.value);

  if (
    isNaN(filas) ||
    isNaN(columnas) ||
    isNaN(totalMinas) ||
    filas < 5 ||
    columnas < 5
  ) {
    pMensaje.textContent = "Error: El tamaño mínimo del tablero es 5x5.";
    pMensaje.style.color = "red";
    return;
  }
  if (totalMinas >= filas * columnas) {
    pMensaje.textContent =
      "Error: Hay demasiadas minas para ese tamaño de tablero.";
    pMensaje.style.color = "red";
    return;
  }

  detenerTemporizador();
  segundos = 0;
  spanTiempo.textContent = "0";
  juegoTerminado = false;
  primerClic = true;
  banderasColocadas = 0;
  celdasReveladas = 0;
  spanMinas.textContent = totalMinas;
  pMensaje.textContent = "";

  mostrarMejorTiempo();
  construirTablero();
}

function construirTablero() {
  tablero = [];
  contenedorTablero.innerHTML = "";

  contenedorTablero.style.display = "grid";
  contenedorTablero.style.gridTemplateColumns = `repeat(${columnas}, 32px)`;
  contenedorTablero.style.gap = "2px";
  contenedorTablero.style.marginTop = "10px";

  for (let f = 0; f < filas; f++) {
    const filaActual = [];
    for (let c = 0; c < columnas; c++) {
      const celdaDOM = document.createElement("button");
      celdaDOM.style.width = "32px";
      celdaDOM.style.height = "32px";
      celdaDOM.style.fontWeight = "bold";
      celdaDOM.style.cursor = "pointer";
      celdaDOM.style.backgroundColor = "#ccc";
      celdaDOM.style.border = "2px outset #eee";

      celdaDOM.addEventListener("click", () => manejarClicIzquierdo(f, c));

      celdaDOM.addEventListener("contextmenu", (e) => {
        e.preventDefault();
        manejarClicDerecho(f, c);
      });

      contenedorTablero.appendChild(celdaDOM);

      filaActual.push({
        fila: f,
        columna: c,
        esMina: false,
        revelada: false,
        tieneBandera: false,
        minasAlrededor: 0,
        elemento: celdaDOM,
      });
    }
    tablero.push(filaActual);
  }

  colocarMinasAleatorias();
  calcularNumerosAdyacentes();
}

function colocarMinasAleatorias() {
  let minasPuestas = 0;
  while (minasPuestas < totalMinas) {
    const f = Math.floor(Math.random() * filas);
    const c = Math.floor(Math.random() * columnas);

    if (!tablero[f][c].esMina) {
      tablero[f][c].esMina = true;
      minasPuestas++;
    }
  }
}

function calcularNumerosAdyacentes() {
  for (let f = 0; f < filas; f++) {
    for (let c = 0; c < columnas; c++) {
      if (tablero[f][c].esMina) continue;

      let contador = 0;
      obtenerVecinos(f, c).forEach((vecino) => {
        if (vecino.esMina) contador++;
      });
      tablero[f][c].minasAlrededor = contador;
    }
  }
}

function obtenerVecinos(f, c) {
  const vecinos = [];
  for (let df = -1; df <= 1; df++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (df === 0 && dc === 0) continue;
      const nf = f + df;
      const nc = c + dc;
      if (nf >= 0 && nf < filas && nc >= 0 && nc < columnas) {
        vecinos.push(tablero[nf][nc]);
      }
    }
  }
  return vecinos;
}

function manejarClicIzquierdo(f, c) {
  if (juegoTerminado) return;
  const celda = tablero[f][c];

  if (celda.revelada || celda.tieneBandera) return;

  if (primerClic) {
    primerClic = false;
    iniciarTemporizador();
  }

  if (celda.esMina) {
    finalizarDerrota(celda);
    return;
  }

  revelarCeldaRecursiva(f, c);

  verificarVictoria();
}

function revelarCeldaRecursiva(f, c) {
  const celda = tablero[f][c];

  if (celda.revelada || celda.tieneBandera || celda.esMina) return;

  celda.revelada = true;
  celdasReveladas++;

  celda.elemento.style.backgroundColor = "#e9e9e9";
  celda.elemento.style.border = "1px solid #999";
  celda.elemento.style.cursor = "default";

  if (celda.minasAlrededor > 0) {
    celda.elemento.textContent = celda.minasAlrededor;
    asignarColorNumero(celda);
    return;
  }

  obtenerVecinos(f, c).forEach((vecino) => {
    revelarCeldaRecursiva(vecino.fila, vecino.columna);
  });
}

function manejarClicDerecho(f, c) {
  if (juegoTerminado) return;
  const celda = tablero[f][c];

  if (celda.revelada) return;

  if (!celda.tieneBandera) {
    celda.tieneBandera = true;
    celda.elemento.textContent = "🚩";
    banderasColocadas++;
  } else {
    celda.tieneBandera = false;
    celda.elemento.textContent = "";
    banderasColocadas--;
  }

  spanMinas.textContent = totalMinas - banderasColocadas;
}

function finalizarDerrota(celdaExplotada) {
  juegoTerminado = true;
  detenerTemporizador();
  pMensaje.textContent = "💥 ¡Game Over! Has pisado una mina.";
  pMensaje.style.color = "red";

  for (let f = 0; f < filas; f++) {
    for (let c = 0; c < columnas; c++) {
      const celda = tablero[f][c];
      if (celda.esMina) {
        celda.elemento.textContent = "💣";
        celda.elemento.style.backgroundColor =
          celda === celdaExplotada ? "#ff4d4d" : "#ddd";
      }
    }
  }
}

function verificarVictoria() {
  const totalCeldasSeguras = filas * columnas - totalMinas;

  if (celdasReveladas === totalCeldasSeguras) {
    juegoTerminado = true;
    detenerTemporizador();
    pMensaje.textContent = `🎉 ¡Felicidades! Has ganado en ${segundos} segundos.`;
    pMensaje.style.color = "green";

    for (let f = 0; f < filas; f++) {
      for (let c = 0; c < columnas; c++) {
        if (tablero[f][c].esMina) {
          tablero[f][c].elemento.textContent = "🚩";
        }
      }
    }
    spanMinas.textContent = "0";

    guardarMejorTiempo();
  }
}

function iniciarTemporizador() {
  temporizador = setInterval(() => {
    segundos++;
    spanTiempo.textContent = segundos;
  }, 1000);
}

function detenerTemporizador() {
  clearInterval(temporizador);
  temporizador = null;
}

function obtenerClaveRecord() {
  return `buscaminas_record_${filas}x${columnas}_${totalMinas}`;
}

function mostrarMejorTiempo() {
  const record = localStorage.getItem(obtenerClaveRecord());
  spanMejorTiempo.textContent = record ? `${record}s` : "--";
}

function guardarMejorTiempo() {
  const clave = obtenerClaveRecord();
  const recordActual = localStorage.getItem(clave);

  if (!recordActual || segundos < parseInt(recordActual)) {
    localStorage.setItem(clave, segundos);
    spanMejorTiempo.textContent = `${segundos}s (¡Nuevo récord!)`;
  }
}

function asignarColorNumero(celda) {
  const colores = {
    1: "blue",
    2: "green",
    3: "red",
    4: "darkblue",
    5: "brown",
    6: "teal",
    7: "black",
    8: "gray",
  };
  celda.elemento.style.color = colores[celda.minasAlrededor] || "black";
}

iniciarJuego();
