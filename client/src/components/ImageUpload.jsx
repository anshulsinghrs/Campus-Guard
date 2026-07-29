import { useState } from 'react';

/**
 * File picker with an inline preview. Calls onChange(File | null).
 */
export default function ImageUpload({ onChange, label = 'Photo (optional)' }) {
  const [preview, setPreview] = useState(null);

  const handle = (e) => {
    const file = e.target.files?.[0] || null;
    onChange?.(file);
    if (preview) URL.revokeObjectURL(preview);
    setPreview(file ? URL.createObjectURL(file) : null);
  };

  const clear = () => {
    onChange?.(null);
    if (preview) URL.revokeObjectURL(preview);
    setPreview(null);
  };

  return (
    <div className="field">
      <span>{label}</span>
      {preview ? (
        <div className="image-preview">
          <img src={preview} alt="preview" />
          <button type="button" className="icon-btn image-preview-remove" onClick={clear} aria-label="Remove image">✕</button>
        </div>
      ) : (
        <label className="upload-drop">
          <input type="file" accept="image/*" onChange={handle} hidden />
          <span>📷 Tap to add a photo</span>
        </label>
      )}
    </div>
  );
}
