
import cvModule from "@techstark/opencv-js";

let cvPromise;

export function loadOpenCV() {
  if (!cvPromise) {
    cvPromise = (async () => {
      if (cvModule instanceof Promise) {
        return await cvModule;
      }

      if (cvModule.Mat) {
        return cvModule;
      }

      await new Promise((resolve) => {
        cvModule.onRuntimeInitialized = resolve;
      });

      return cvModule;
    })();
  }

  return cvPromise;
}
