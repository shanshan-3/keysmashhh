import { useCallback, useEffect, useRef, useState } from "react";
import { createRoomController } from "./liveRoom.js";

export default function useLiveRoom({ code, name, transport }) {
  const controllerRef = useRef(null);
  const [state, setState] = useState(null);

  useEffect(() => {
    if (!code || !name || !transport) {
      setState(null);
      return;
    }
    const controller = createRoomController({
      code,
      name,
      transport,
      onChange: (next) => setState(next),
    });
    controllerRef.current = controller;
    controller.connect();
    return () => {
      controllerRef.current = null;
      controller.destroy();
    };
  }, [code, name, transport]);

  const setWordCount = useCallback((count) => {
    controllerRef.current?.setWordCount(count);
  }, []);

  const startRace = useCallback((words) => {
    return controllerRef.current?.startRace(words) ?? false;
  }, []);

  const reportProgress = useCallback((progress) => {
    controllerRef.current?.reportProgress(progress);
  }, []);

  const reportFinish = useCallback((result) => {
    return controllerRef.current?.reportFinish(result) ?? false;
  }, []);

  const reconnect = useCallback(() => {
    controllerRef.current?.reconnect();
  }, []);

  return {
    state,
    setWordCount,
    startRace,
    reportProgress,
    reportFinish,
    reconnect,
  };
}
