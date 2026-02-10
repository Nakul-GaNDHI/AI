import React, { useEffect, useRef, useState } from "react";
import * as faceDetection from "@mediapipe/face_detection";
import { Camera } from "@mediapipe/camera_utils";

const ProctoringCamera: React.FC = () => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [warning, setWarning] = useState<string | null>(null);

  useEffect(() => {
    let camera: Camera | null = null;
    let lastWarningTime = 0;

    const showWarning = (msg: string) => {
      const now = Date.now();
      if (now - lastWarningTime > 3000) {
        setWarning(msg);
        lastWarningTime = now;
      }
    };

    // ---------- FACE DETECTOR ----------
    const faceDetector = new faceDetection.FaceDetection({
      locateFile: (file) =>
        `https://cdn.jsdelivr.net/npm/@mediapipe/face_detection/${file}`,
    });

    faceDetector.setOptions({
      model: "short",
      minDetectionConfidence: 0.7,
    });

    faceDetector.onResults((results) => {
      if (!results.detections || results.detections.length === 0) {
        showWarning("⚠️ Face not detected! Stay in front of camera");
      }

      if (results.detections.length > 1) {
        showWarning("⚠️ Multiple faces detected!");
      }
    });

    // ---------- CAMERA ----------
    if (videoRef.current) {
      camera = new Camera(videoRef.current, {
        onFrame: async () => {
          if (videoRef.current) {
            await faceDetector.send({ image: videoRef.current });
          }
        },
        width: 320,
        height: 240,
      });

      camera.start();
    }

    // ---------- TAB SWITCH ----------
    const handleVisibilityChange = () => {
      if (document.hidden) {
        showWarning("⚠️ Tab switch detected!");
      }
    };

    // ---------- WINDOW BLUR ----------
    const handleBlur = () => {
      showWarning("⚠️ Window changed or minimized!");
    };

    // ---------- DEVICE CHANGE ----------
    const handleDeviceChange = () => {
      showWarning("⚠️ Camera/Microphone device changed!");
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("blur", handleBlur);
    navigator.mediaDevices.addEventListener(
      "devicechange",
      handleDeviceChange
    );

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("blur", handleBlur);
      navigator.mediaDevices.removeEventListener(
        "devicechange",
        handleDeviceChange
      );
      if (camera) camera.stop();
    };
  }, []);

  return (
    <div className="fixed right-5 top-5 z-50">
      <video
        ref={videoRef}
        autoPlay
        muted
        playsInline
        className="w-40 h-32 rounded-lg border-2 border-red-500 bg-black"
      />

      {warning && (
        <div className="mt-2 text-xs bg-red-100 text-red-700 p-2 rounded">
          {warning}
        </div>
      )}
    </div>
  );
};

export default ProctoringCamera;
