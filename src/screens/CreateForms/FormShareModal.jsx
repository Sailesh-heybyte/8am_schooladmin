import { useEffect, useState } from "react";

import QRCode from "qrcode";

import { getPublicFormUrl } from "../../mocks/forms.js";
import { downloadFormQr } from "../../utils/downloadQr.js";
import { DEFAULT_FORM_TITLE } from "./formHelpers.js";

function FormShareModal({
  form,
  onClose,
  heading = "Form published",
  qrView = false,
}) {
  // State management
  const [qrSrc, setQrSrc] = useState("");
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");

  // Effects
  useEffect(() => {
    const shareUrl = getPublicFormUrl(form);
    if (!shareUrl) {
      setQrSrc("");
      return;
    }

    let isMounted = true;
    QRCode.toDataURL(shareUrl, { width: 240, margin: 1 })
      .then((src) => {
        if (isMounted) setQrSrc(src);
      })
      .catch(() => {
        if (isMounted) setError("Could not generate the QR code.");
      });

    return () => {
      isMounted = false;
    };
  }, [form]);

  useEffect(() => {
    if (!copied) return undefined;
    const timeoutId = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(timeoutId);
  }, [copied]);

  // Data processing
  const publicUrl = getPublicFormUrl(form);

  // Event handlers
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopied(true);
    } catch {
      setError("Could not copy the form link.");
    }
  };

  const handleDownload = async () => {
    if (!publicUrl) return;
    try {
      await downloadFormQr(form, publicUrl);
    } catch {
      setError("Could not download the QR code.");
    }
  };

  // UI rendering
  return (
    <div className="add-user-overlay" onMouseDown={onClose}>
      <div
        className="add-user-modal is-medium"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="add-user-header">
          <div>
            <h2>{heading}</h2>
            <p>{form.title || DEFAULT_FORM_TITLE}</p>
          </div>
          <div className="form-share-header-actions">
            {qrView && publicUrl && (
              <button
                type="button"
                className="add-user-close form-share-download"
                title="Download QR"
                aria-label="Download QR"
                onClick={handleDownload}
                disabled={!qrSrc}
              >
                <i className="bi bi-download"></i>
              </button>
            )}
            <button type="button" className="add-user-close" onClick={onClose}>
              <i className="bi bi-x"></i>
            </button>
          </div>
        </div>

        <div className="add-user-body is-padded">
          {publicUrl && (
            <>
              {!qrView && (
                <div className="form-share-link">
                  <label>Public link</label>
                  <div className="form-share-link-row">
                    <input type="text" value={publicUrl} readOnly />
                    <button
                      type="button"
                      className="secondary-button form-share-copy"
                      onClick={handleCopy}
                    >
                      <i
                        className={`bi ${copied ? "bi-check2" : "bi-copy"}`}
                      ></i>
                      {copied ? "Copied" : "Copy"}
                    </button>
                  </div>
                </div>
              )}

              <div className={`form-share-qr${qrView ? " is-qr-view" : ""}`}>
                {qrSrc ? (
                  <img
                    src={qrSrc}
                    alt={`QR code for ${form.title || DEFAULT_FORM_TITLE}`}
                  />
                ) : (
                  <p>Generating QR code...</p>
                )}
              </div>
            </>
          )}

          {error && <div className="add-user-error is-inline">{error}</div>}
        </div>

        <div className="add-user-footer">
          <button type="button" className="modal-cancel" onClick={onClose}>
            Close
          </button>
          {!qrView && publicUrl && (
            <button
              type="button"
              className="modal-save"
              onClick={handleDownload}
              disabled={!qrSrc}
            >
              Download QR
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default FormShareModal;
