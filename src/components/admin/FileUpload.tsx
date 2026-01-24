import { useState, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Upload, X, FileText, Music, Loader2, CheckCircle } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface FileUploadProps {
  bucket: "books" | "podcasts";
  accept: string;
  value?: string;
  onChange: (url: string) => void;
  label: string;
  placeholder?: string;
}

export function FileUpload({ bucket, accept, value, onChange, label, placeholder }: FileUploadProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [dragActive, setDragActive] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const getFileIcon = () => {
    if (bucket === "books") return <FileText className="h-8 w-8 text-muted-foreground" />;
    return <Music className="h-8 w-8 text-muted-foreground" />;
  };

  const getFileType = () => {
    if (bucket === "books") return "PDF";
    return "MP3";
  };

  const uploadFile = async (file: File) => {
    if (!file) return;

    // Validate file type
    const validTypes = bucket === "books" 
      ? ["application/pdf"] 
      : ["audio/mpeg", "audio/mp3"];
    
    if (!validTypes.includes(file.type)) {
      toast.error(`Please upload a valid ${getFileType()} file`);
      return;
    }

    // Validate file size (50MB for PDFs, 100MB for audio)
    const maxSize = bucket === "books" ? 50 * 1024 * 1024 : 100 * 1024 * 1024;
    if (file.size > maxSize) {
      toast.error(`File size must be less than ${bucket === "books" ? "50MB" : "100MB"}`);
      return;
    }

    setIsUploading(true);
    setUploadProgress(0);

    try {
      // Generate unique filename
      const fileExt = file.name.split(".").pop();
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;

      // Simulate progress for better UX
      const progressInterval = setInterval(() => {
        setUploadProgress(prev => Math.min(prev + 10, 90));
      }, 200);

      const { data, error } = await supabase.storage
        .from(bucket)
        .upload(fileName, file, {
          cacheControl: "3600",
          upsert: false,
        });

      clearInterval(progressInterval);

      if (error) throw error;

      // Get public URL
      const { data: urlData } = supabase.storage
        .from(bucket)
        .getPublicUrl(data.path);

      setUploadProgress(100);
      onChange(urlData.publicUrl);
      toast.success(`${getFileType()} uploaded successfully!`);
    } catch (error: any) {
      console.error("Upload error:", error);
      toast.error(error.message || "Failed to upload file");
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      uploadFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      uploadFile(e.target.files[0]);
    }
  };

  const clearFile = () => {
    onChange("");
    if (inputRef.current) {
      inputRef.current.value = "";
    }
  };

  const getFileName = (url: string) => {
    if (!url) return "";
    const parts = url.split("/");
    return decodeURIComponent(parts[parts.length - 1]);
  };

  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      
      {value ? (
        <div className="flex items-center gap-3 p-3 rounded-lg border bg-muted/50">
          <div className="flex-shrink-0">
            {bucket === "books" ? (
              <FileText className="h-6 w-6 text-primary" />
            ) : (
              <Music className="h-6 w-6 text-primary" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">{getFileName(value)}</p>
            <p className="text-xs text-muted-foreground">Uploaded successfully</p>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle className="h-5 w-5 text-green-500" />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={clearFile}
              className="h-8 w-8"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>
      ) : (
        <div
          className={cn(
            "relative border-2 border-dashed rounded-lg p-6 transition-colors",
            dragActive ? "border-primary bg-primary/5" : "border-muted-foreground/25 hover:border-primary/50",
            isUploading && "pointer-events-none opacity-60"
          )}
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
        >
          <input
            ref={inputRef}
            type="file"
            accept={accept}
            onChange={handleFileChange}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            disabled={isUploading}
          />
          
          <div className="flex flex-col items-center justify-center gap-2 text-center">
            {isUploading ? (
              <>
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
                <p className="text-sm font-medium">Uploading... {uploadProgress}%</p>
                <div className="w-full max-w-xs bg-muted rounded-full h-2 overflow-hidden">
                  <div 
                    className="h-full bg-primary transition-all duration-300"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </>
            ) : (
              <>
                {getFileIcon()}
                <div className="space-y-1">
                  <p className="text-sm font-medium">
                    Drop your {getFileType()} here or{" "}
                    <span className="text-primary">browse</span>
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {placeholder || `Maximum file size: ${bucket === "books" ? "50MB" : "100MB"}`}
                  </p>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Manual URL input as fallback */}
      <div className="space-y-1">
        <p className="text-xs text-muted-foreground">Or paste a URL:</p>
        <Input
          type="url"
          value={value || ""}
          onChange={(e) => onChange(e.target.value)}
          placeholder={`https://example.com/file.${bucket === "books" ? "pdf" : "mp3"}`}
          disabled={isUploading}
        />
      </div>
    </div>
  );
}
