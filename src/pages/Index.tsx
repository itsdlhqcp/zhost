import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Auth } from "@/components/Auth";
import { VideoPlayer } from "@/components/VideoPlayer";
import { OverlayEditor } from "@/components/OverlayEditor";
import { OverlayCanvas } from "@/components/OverlayCanvas";
import { Button } from "@/components/ui/button";
import { Video, LogOut } from "lucide-react";
import { toast } from "sonner";

interface Overlay {
  id: string;
  name: string;
  type: "logo" | "text";
  content: string;
  position_x: number;
  position_y: number;
  width: number;
  height: number;
  font_size?: number;
  color?: string;
  background_color?: string;
  z_index: number;
  visible: boolean;
}

const Index = () => {
  const [session, setSession] = useState(null);
  const [rtspUrl, setRtspUrl] = useState("");
  const [overlays, setOverlays] = useState<Overlay[]>([]);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (session) {
      loadStreamSettings();
      loadOverlays();
    }
  }, [session]);

  const loadStreamSettings = async () => {
    const { data, error } = await supabase
      .from('stream_settings')
      .select('*')
      .single();

    if (!error && data) {
      setRtspUrl(data.rtsp_url || "");
    }
  };

  const loadOverlays = async () => {
    const { data, error } = await supabase
      .from('overlays')
      .select('*')
      .order('created_at', { ascending: true });

    if (!error && data) {
      setOverlays(data as Overlay[]);
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    toast.success("Signed out successfully");
  };

  if (!session) {
    return <Auth />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-secondary">
      <header className="border-b border-primary/20 bg-card/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
              <Video className="w-6 h-6 text-primary" />
            </div>
            <div>
              <h1 className="text-xl font-bold">StreamLab</h1>
              <p className="text-xs text-muted-foreground">Professional Broadcasting</p>
            </div>
          </div>
          <Button variant="secondary" onClick={handleSignOut} size="sm">
            <LogOut className="w-4 h-4 mr-2" />
            Sign Out
          </Button>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div>
              <h2 className="text-2xl font-bold mb-4">Live Stream</h2>
              <VideoPlayer rtspUrl={rtspUrl} onRtspUrlChange={setRtspUrl} />
            </div>

            <div>
              <h2 className="text-2xl font-bold mb-4">Overlay Preview</h2>
              <OverlayCanvas overlays={overlays} onOverlaysChange={setOverlays} />
            </div>
          </div>

          <div className="space-y-6">
            <OverlayEditor onOverlayCreate={(overlay) => setOverlays([...overlays, overlay])} />
          </div>
        </div>
      </main>
    </div>
  );
};

export default Index;
