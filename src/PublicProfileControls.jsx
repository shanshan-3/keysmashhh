import { useEffect, useRef, useState } from "react";
import {
  handleError,
  loadOwnerProfile,
  normalizeHandle,
  profileError,
  renameHandle,
  savePublication,
} from "./profiles.js";

export default function PublicProfileControls({ user, onProfileChange }) {
  const [profile, setProfile] = useState(null);
  const [handle, setHandle] = useState("");
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [retry, setRetry] = useState(0);
  const [editing, setEditing] = useState(false);
  const editInput = useRef(null);
  const editTrigger = useRef(null);
  const active = useRef(false);
  const mutation = useRef(null);
  const url = profile?.handle
    ? `${window.location.origin}/u/${profile.handle}`
    : "";
  const invalid =
    handle && handle !== profile?.handle ? handleError(handle) : "";

  useEffect(() => {
    active.current = true;
    let cancelled = false;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    setLoading(true);
    setEditing(false);
    setMessage("");
    setError("");
    loadOwnerProfile(user.id, controller.signal)
      .then(
        (data) => {
          if (cancelled) return;
          setProfile(data || { handle: null, published: false });
          setHandle(data?.handle || "");
          onProfileChange?.(data || { handle: null, published: false });
        },
        (failure) => {
          if (!cancelled) setError(profileError(failure));
        },
      )
      .finally(() => {
        clearTimeout(timeout);
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
      active.current = false;
      clearTimeout(timeout);
      controller.abort();
      mutation.current?.abort();
    };
  }, [user.id, retry, onProfileChange]);

  useEffect(() => {
    if (editing) editInput.current?.focus();
  }, [editing]);

  function finishEditing() {
    setEditing(false);
    requestAnimationFrame(() => editTrigger.current?.focus());
  }

  async function rename() {
    if (mutation.current) return;
    const nextHandle = normalizeHandle(handle);
    if (nextHandle === profile.handle) {
      setError("");
      setMessage("Your username is the same.");
      finishEditing();
      return;
    }
    const validation = handleError(nextHandle);
    if (validation) {
      setError(validation);
      return;
    }
    await mutate(
      (signal) => renameHandle(user.id, nextHandle, signal, profile.handle),
      (data) => {
        setMessage(
          data.published
            ? "Username saved. Your link has changed, and the old one no longer works."
            : "Username saved. Your profile is still private.",
        );
        finishEditing();
      },
    );
  }

  async function publish(published) {
    if (mutation.current) return;
    const nextHandle = profile.handle || normalizeHandle(handle);
    const validation = profile.handle ? "" : handleError(nextHandle);
    if (validation) {
      setError(validation);
      return;
    }
    await mutate(
      (signal) =>
        savePublication(user.id, nextHandle, published, signal, profile.handle),
      () => {
        setMessage(
          published
            ? "Your profile is public. Anyone with the link can see it."
            : "Your profile is private again. Your username and tests are kept.",
        );
      },
    );
  }

  async function mutate(request, onSuccess) {
    const controller = new AbortController();
    mutation.current = controller;
    const timeout = setTimeout(() => controller.abort(), 10000);
    setPending(true);
    setError("");
    setMessage("");
    try {
      const data = await request(controller.signal);
      if (active.current) {
        setProfile(data);
        setHandle(data.handle);
        onProfileChange?.(data);
        onSuccess(data);
      }
    } catch (failure) {
      if (active.current) setError(profileError(failure));
    } finally {
      clearTimeout(timeout);
      mutation.current = null;
      if (active.current) setPending(false);
    }
  }

  async function copyUrl() {
    setMessage("");
    try {
      await navigator.clipboard.writeText(url);
      if (active.current) setMessage("Link copied.");
    } catch {
      if (active.current)
        setMessage(
          "Could not copy. Select the link above and copy it yourself.",
        );
    }
  }

  return (
    <section
      className="profile-controls"
      aria-labelledby="profile-settings-title"
    >
      <div className="section-heading">
        <h2 id="profile-settings-title">Public profile</h2>
        <span>{profile?.published ? "Public" : "Private"}</span>
      </div>
      <p>
        Share a page with your username, averages, and bests. Your email and
        single tests stay private.
      </p>
      {loading ? (
        <p role="status">Loading...</p>
      ) : !profile ? (
        <>
          <p role="alert">{error}</p>
          <button className="button" onClick={() => setRetry((n) => n + 1)}>
            Try again
          </button>
        </>
      ) : (
        <>
          {!profile.handle && (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                publish(true);
              }}
            >
              <label htmlFor="profile-handle">Choose a username</label>
              <div className="profile-actions">
                <input
                  id="profile-handle"
                  value={handle}
                  onChange={(event) => {
                    setHandle(normalizeHandle(event.target.value));
                    setError("");
                    setMessage("");
                  }}
                  disabled={pending}
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  aria-describedby="handle-rules handle-feedback"
                  aria-invalid={!!invalid}
                />
                <button
                  className="button primary"
                  disabled={pending || !!invalid || !handle}
                >
                  {pending ? "Making public..." : "Make profile public"}
                </button>
              </div>
              <p id="handle-rules" className="muted">
                3–20 lowercase letters or numbers, with single hyphens between
                words.
              </p>
              <p id="handle-feedback" role="status">
                {invalid}
              </p>
            </form>
          )}
          {profile.handle && (
            <>
              {editing ? (
                <form
                  onSubmit={(event) => {
                    event.preventDefault();
                    rename();
                  }}
                >
                  <label htmlFor="edit-profile-handle">Change username</label>
                  <div className="profile-actions">
                    <input
                      ref={editInput}
                      id="edit-profile-handle"
                      value={handle}
                      onChange={(event) => {
                        setHandle(normalizeHandle(event.target.value));
                        setError("");
                        setMessage("");
                      }}
                      disabled={pending}
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      aria-describedby="edit-handle-rules edit-handle-feedback"
                      aria-invalid={!!invalid}
                    />
                    <button
                      className="button primary"
                      disabled={pending || !!invalid || !handle}
                    >
                      {pending ? "Saving..." : "Save username"}
                    </button>
                    <button
                      type="button"
                      className="button"
                      disabled={pending}
                      onClick={() => {
                        setHandle(profile.handle);
                        setError("");
                        setMessage("");
                        finishEditing();
                      }}
                    >
                      Cancel
                    </button>
                  </div>
                  <p id="edit-handle-rules" className="muted">
                    3–20 letters or numbers, with single hyphens between words.
                    {profile.published &&
                      " Your current link will stop working."}
                  </p>
                  <p id="edit-handle-feedback" role="status">
                    {invalid}
                  </p>
                </form>
              ) : (
                <button
                  ref={editTrigger}
                  className="button"
                  disabled={pending}
                  onClick={() => {
                    setEditing(true);
                    setHandle(profile.handle);
                    setError("");
                    setMessage("");
                  }}
                >
                  Change username
                </button>
              )}
              <label htmlFor="profile-url">
                {profile.published
                  ? "Your link"
                  : "Your link (not working while private)"}
              </label>
              <div className="profile-actions">
                <input
                  id="profile-url"
                  readOnly
                  value={url}
                  onFocus={(event) => event.target.select()}
                />
                {profile.published && (
                  <button className="button" onClick={copyUrl}>
                    Copy link
                  </button>
                )}
              </div>
              {profile.published ? (
                <>
                  <p>
                    Making it private turns off this link. Your username and
                    tests are kept.
                  </p>
                  <button
                    className="button"
                    disabled={pending || editing}
                    onClick={() => publish(false)}
                  >
                    {pending && !editing
                      ? "Making private..."
                      : "Make profile private"}
                  </button>
                </>
              ) : (
                <button
                  className="button primary"
                  disabled={pending || editing}
                  onClick={() => publish(true)}
                >
                  {pending && !editing
                    ? "Making public..."
                    : "Make profile public"}
                </button>
              )}
            </>
          )}
          <p role="alert">{error}</p>
          {error && (
            <button
              className="button"
              disabled={pending}
              onClick={() => setRetry((n) => n + 1)}
            >
              Reload
            </button>
          )}
          <p role="status">{message}</p>
        </>
      )}
    </section>
  );
}
