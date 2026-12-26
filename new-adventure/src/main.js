
import { createGame } from "./game.js";

const canvas = document.getElementById("renderCanvas");
const loadingScreen = document.getElementById("loading-screen");
const loadingStatus = document.getElementById("loading-status");
const errorMessage = document.getElementById("error-message");

function showError(message) {
  loadingStatus.textContent = "The adventure could not start.";
  errorMessage.style.display = "block";
  errorMessage.textContent = message;
  console.error(message);
}

async function startAdventure() {
  try {
    if (!canvas) {
      throw new Error("The game canvas was not found.");
    }

    if (!window.BABYLON) {
      throw new Error(
        "Babylon.js did not load. Check your internet connection."
      );
    }

    loadingStatus.textContent = "Starting the 3D engine...";

    const engine = new BABYLON.Engine(
      canvas,
      true,
      {
        preserveDrawingBuffer: false,
        stencil: true,
        antialias: true,
        adaptToDeviceRatio: true
      }
    );

    loadingStatus.textContent = "Preparing the adventure world...";

    const game = await createGame(engine, canvas);

    engine.runRenderLoop(() => {
      if (game && game.scene) {
        game.scene.render();
      }
    });

    window.addEventListener("resize", () => {
      engine.resize();
    });

    loadingScreen.classList.add("hidden");

    window.newtonGame = game;

    console.log("Newton's Scientific Adventure engine started.");

  } catch (error) {
    showError(
      error instanceof Error
        ? error.message
        : String(error)
    );
  }
}

startAdventure();
