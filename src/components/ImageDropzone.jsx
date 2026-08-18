import { useRef, useState } from "react";
import { Image as ImageIcon, X, Upload } from "lucide-react";

/**
 * Drag-and-drop (or click-to-browse) image picker.
 * Stores the image as a base64 data URL for now — swap `onChange` to
 * upload to Supabase Storage later and store the returned public URL
 * instead (see TODO(supabase) in db.js).
 */
export default function ImageDropzone({ value, onChange, compact = false }) {
  const inputRef = useRef(null);
  const [dragOver, setDragOver] = useState(false);

  const readFile = (file) => {
    if (!file || !file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = () => onChange(reader.result);
    reader.readAsDataURL(file);
  };

  const onDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    readFile(e.dataTransfer.files?.[0]);
  };

  if (value) {
    return (
      <div className={`relative group rounded-lg overflow-hidden border border-gray-200 ${compact ? "w-16 h-16" : "w-full h-28"}`}>
        <img src={value} alt="Item" className="w-full h-full object-cover" />
        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); onChange(null); }}
          className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/60 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
        >
          <X size={12} />
        </button>
        {!compact && (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="absolute inset-x-0 bottom-0 bg-black/50 text-white text-[11px] py-1 opacity-0 group-hover:opacity-100 transition-opacity"
          >
            Replace image
          </button>
        )}
        <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={(e) => readFile(e.target.files?.[0])} />
      </div>
    );
  }

  return (
    <div
      onClick={() => inputRef.current?.click()}
      onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
      onDragLeave={() => setDragOver(false)}
      onDrop={onDrop}
      className={`flex flex-col items-center justify-center gap-1 border border-dashed rounded-lg cursor-pointer transition-colors ${compact ? "w-16 h-16" : "w-full h-28"} ${
        dragOver ? "border-violet-500 bg-violet-50" : "border-gray-300 text-gray-400 hover:border-violet-400 hover:text-violet-500"
      }`}
    >
      {dragOver ? <Upload size={compact ? 14 : 18} /> : <ImageIcon size={compact ? 14 : 18} />}
      {!compact && <span className="text-[11.5px]">Drag &amp; drop or click</span>}
      <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={(e) => readFile(e.target.files?.[0])} />
    </div>
  );
}
