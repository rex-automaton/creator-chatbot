"use client";

import { useRef } from "react";

interface AvatarUploadProps {
  imageUrl: string | null;
  onUpload: (file: File) => void;
}

export function AvatarUpload({ imageUrl, onUpload }: AvatarUploadProps) {
  const fileRef = useRef<HTMLInputElement>(null);

  return (
    <div
      onClick={() => fileRef.current?.click()}
      className="w-24 h-24 rounded-full bg-white/10 border-2 border-dashed border-white/20 flex items-center justify-center cursor-pointer hover:border-indigo-500 transition-all overflow-hidden"
    >
      {imageUrl ? (
        <img
          src={imageUrl}
          alt="Avatar"
          className="w-full h-full object-cover"
        />
      ) : (
        <span className="text-gray-500 text-sm text-center">Upload photo</span>
      )}
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => e.target.files?.[0] && onUpload(e.target.files[0])}
      />
    </div>
  );
}
