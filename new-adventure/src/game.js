
export async function createGame(engine, canvas) {
  if (!engine || !canvas) {
    throw new Error("The 3D engine or game canvas is missing.");
  }

  const scene = new BABYLON.Scene(engine);

  // Background atmosphere
  scene.clearColor = new BABYLON.Color4(
    0.42, 0.62, 0.72, 1
  );

  // Main exploration camera
  const camera = new BABYLON.ArcRotateCamera(
    "NewtonAdventureCamera",
    -Math.PI / 2,
    Math.PI / 3,
    12,
    BABYLON.Vector3.Zero(),
    scene
  );

  camera.lowerRadiusLimit = 3;
  camera.upperRadiusLimit = 30;
  camera.wheelPrecision = 60;
  camera.panningSensibility = 80;

  camera.attachControl(canvas, true);

  // Natural ambient lighting
  const ambientLight = new BABYLON.HemisphericLight(
    "AmbientLight",
    new BABYLON.Vector3(0, 1, 0),
    scene
  );

  ambientLight.intensity = 0.8;

  // Directional sunlight
  const sunlight = new BABYLON.DirectionalLight(
    "Sunlight",
    new BABYLON.Vector3(-0.5, -1, 0.4),
    scene
  );

  sunlight.position = new BABYLON.Vector3(20, 30, -20);
  sunlight.intensity = 1.0;

  // Return the scene components to the main program
  return {
    scene,
    camera,
    ambientLight,
    sunlight
  };
}
