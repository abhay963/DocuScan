import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { API_URL } from "./api";

const UploadContext = createContext(null);
const STORAGE_KEY = "docuscan-uploads";

const TERMINAL = new Set(["extracted", "needs_review", "confirmed", "failed"]);

function loadPersisted() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw).map((j) => ({ ...j, progress: j.progress ?? 100 }));
  } catch {
    return [];
  }
}

export function UploadProvider({ children }) {
  const [jobs, setJobs] = useState(loadPersisted);
  const [minimized, setMinimized] = useState(false);
  const timers = useRef({});

  useEffect(() => {
    try {
      sessionStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(jobs.map(({ id, fileName, fileSize, status, docId, stage, progress, error, docType }) => ({ id, fileName, fileSize, status, docId, stage, progress, error, docType })))
      );
    } catch { /* quota */ }
  }, [jobs]);

  const patch = useCallback((id, p) => {
    setJobs((js) => js.map((j) => (j.id === id ? { ...j, ...p } : j)));
  }, []);

  const pollDoc = useCallback((jobId, docId) => {
    clearInterval(timers.current[jobId]);
    timers.current[jobId] = setInterval(async () => {
      try {
        const res = await fetch(`${API_URL}/api/v1/documents/${docId}`, { credentials: "include" });
        const json = await res.json();
        if (!res.ok || !json.success) return;
        const d = json.data;
        const status = d.status;
        if (TERMINAL.has(status)) {
          clearInterval(timers.current[jobId]);
          patch(jobId, {
            status: status === "failed" ? "failed" : "done",
            docStatus: status,
            docType: d.doc_type,
            confidence: d.extraction?.confidence,
            stage: status === "failed" ? "failed" : "done",
            error: d.error || null,
          });
        } else {
          patch(jobId, { status: "processing", stage: d.processing_stage || "processing", docStatus: status });
        }
      } catch { /* keep polling */ }
    }, 2500);
  }, [patch]);

  // Resume polling for persisted jobs that already have a docId
  useEffect(() => {
    for (const j of jobs) {
      if (j.docId && !TERMINAL.has(j.docStatus) && j.status !== "failed" && !timers.current[j.id]) {
        patch(j.id, { status: "processing" });
        pollDoc(j.id, j.docId);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const upload = useCallback((file) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const job = {
      id, fileName: file.name, fileSize: file.size,
      status: "uploading", stage: "uploading", progress: 0, docId: null,
    };
    setJobs((js) => [job, ...js]);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${API_URL}/api/v1/documents`);
    xhr.withCredentials = true;
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) patch(id, { progress: Math.round((e.loaded / e.total) * 100) });
    };
    xhr.onload = () => {
      try {
        const json = JSON.parse(xhr.responseText);
        if (xhr.status === 409 || json.duplicate) {
          patch(id, { status: "done", stage: "done", docStatus: "duplicate", progress: 100 });
          return;
        }
        if (xhr.status >= 400 || !json.success) {
          patch(id, { status: "failed", stage: "failed", error: json.message || "Upload failed", progress: 100 });
          return;
        }
        const docId = json.data?.id || json.data?.document?.id;
        patch(id, { status: "processing", stage: "queued", docId, progress: 100 });
        pollDoc(id, docId);
      } catch {
        patch(id, { status: "failed", stage: "failed", error: "Unexpected server response" });
      }
    };
    xhr.onerror = () => patch(id, { status: "failed", stage: "failed", error: "Network error — check your connection" });
    xhr.ontimeout = () => patch(id, { status: "failed", stage: "failed", error: "Upload timed out" });
    xhr.timeout = 120000;

    const fd = new FormData();
    fd.append("file", file);
    xhr.send(fd);
    return id;
  }, [patch, pollDoc]);

  const retry = useCallback((jobId) => {
    // Retry requires the original File object — only possible within the same session.
    setJobs((js) => js.map((j) => (j.id === jobId ? { ...j, status: "failed", error: "Retry from the Documents page (file handle expired)" } : j)));
  }, []);

  const dismiss = useCallback((jobId) => {
    clearInterval(timers.current[jobId]);
    setJobs((js) => js.filter((j) => j.id !== jobId));
  }, []);

  const clearFinished = useCallback(() => {
    setJobs((js) => js.filter((j) => !["done", "failed"].includes(j.status)));
  }, []);

  return (
    <UploadContext.Provider value={{ jobs, minimized, setMinimized, upload, retry, dismiss, clearFinished }}>
      {children}
    </UploadContext.Provider>
  );
}

export function useUploads() {
  return useContext(UploadContext);
}
