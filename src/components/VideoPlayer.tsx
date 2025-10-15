import { useState, useRef, useEffect } from "react";
import Hls from "hls.js";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Play, Pause, Volume2, VolumeX, Settings } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

interface VideoPlayerProps {
  rtspUrl: string;
  onRtspUrlChange: (url: string) => void;
}

export const VideoPlayer = ({ rtspUrl, onRtspUrlChange }: VideoPlayerProps) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(1);
  const [localUrl, setLocalUrl] = useState(rtspUrl);
  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<Hls | null>(null);

  useEffect(() => {
    setLocalUrl(rtspUrl);
  }, [rtspUrl]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !rtspUrl) return;

    // Clean up existing HLS instance
    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    // Check if URL is HLS stream
    if (rtspUrl.includes('.m3u8') || rtspUrl.startsWith('http')) {
      if (Hls.isSupported()) {
        const hls = new Hls({
          enableWorker: true,
          lowLatencyMode: true,
        });
        hlsRef.current = hls;
        hls.loadSource(rtspUrl);
        hls.attachMedia(video);
        
        hls.on(Hls.Events.MANIFEST_PARSED, () => {
          console.log('HLS manifest loaded');
          toast.success("Stream loaded successfully");
        });

        hls.on(Hls.Events.ERROR, (event, data) => {
          if (data.fatal) {
            console.error('HLS error:', data);
            toast.error("Failed to load stream");
          }
        });
      } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
        // Native HLS support (Safari)
        video.src = rtspUrl;
      }
    }

    return () => {
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
    };
  }, [rtspUrl]);

  const handlePlayPause = () => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause();
      } else {
        videoRef.current.play().catch(err => {
          toast.error("Failed to play video");
          console.error(err);
        });
      }
      setIsPlaying(!isPlaying);
    }
  };

  const handleVolumeChange = (value: number) => {
    setVolume(value);
    if (videoRef.current) {
      videoRef.current.volume = value;
    }
  };

  const handleMuteToggle = () => {
    if (videoRef.current) {
      videoRef.current.muted = !isMuted;
      setIsMuted(!isMuted);
    }
  };

  const handleUrlSubmit = async () => {
    onRtspUrlChange(localUrl);
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const { error } = await supabase
        .from('stream_settings')
        .upsert({
          user_id: user.id,
          rtsp_url: localUrl,
        });
      
      if (error) {
        toast.error("Failed to save stream URL");
      } else {
        toast.success("Stream URL saved");
      }
    }
  };

  return (
    <Card className="overflow-hidden border-primary/20">
      <div className="relative bg-black aspect-video flex items-center justify-center">
        <video
          ref={videoRef}
          className="w-full h-full"
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          controls={false}
        />
        
        {!rtspUrl && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="text-center text-muted-foreground">
              <Settings className="w-16 h-16 mx-auto mb-4 opacity-50" />
              <p className="text-sm">Stream Player</p>
              <p className="text-xs mt-2 max-w-md px-4">
                Enter an HLS stream URL (.m3u8) below. Use MediaMTX or FFmpeg to convert RTSP to HLS.
              </p>
            </div>
          </div>
        )}
      </div>

      <div className="p-4 space-y-4 bg-card">
        <div className="flex items-center gap-2">
          <Input
            type="text"
            placeholder="Enter HLS stream URL (http://.../stream.m3u8)"
            value={localUrl}
            onChange={(e) => setLocalUrl(e.target.value)}
            className="flex-1"
          />
          <Button onClick={handleUrlSubmit} variant="secondary">
            Set URL
          </Button>
        </div>

        <div className="flex items-center gap-4">
          <Button
            variant="secondary"
            size="icon"
            onClick={handlePlayPause}
          >
            {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          </Button>

          <Button
            variant="secondary"
            size="icon"
            onClick={handleMuteToggle}
          >
            {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </Button>

          <input
            type="range"
            min="0"
            max="1"
            step="0.1"
            value={volume}
            onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
            className="flex-1 accent-primary"
          />
        </div>
      </div>
    </Card>
  );
};