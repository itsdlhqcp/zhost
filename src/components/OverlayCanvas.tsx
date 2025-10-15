import { useState, useEffect } from "react";
import { Rnd } from "react-rnd";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Eye, EyeOff, Trash2, GripVertical } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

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

interface OverlayCanvasProps {
  overlays: Overlay[];
  onOverlaysChange: (overlays: Overlay[]) => void;
}

export const OverlayCanvas = ({ overlays, onOverlaysChange }: OverlayCanvasProps) => {
  const [localOverlays, setLocalOverlays] = useState<Overlay[]>(overlays);

  useEffect(() => {
    setLocalOverlays(overlays);
  }, [overlays]);

  const handleDragStop = async (id: string, d: { x: number; y: number }) => {
    const updated = localOverlays.map(overlay =>
      overlay.id === id
        ? { ...overlay, position_x: d.x, position_y: d.y }
        : overlay
    );
    setLocalOverlays(updated);
    onOverlaysChange(updated);

    const { error } = await supabase
      .from('overlays')
      .update({ position_x: d.x, position_y: d.y })
      .eq('id', id);

    if (error) {
      toast.error("Failed to update overlay position");
    }
  };

  const handleResizeStop = async (
    id: string,
    ref: HTMLElement,
    position: { x: number; y: number }
  ) => {
    const width = parseInt(ref.style.width);
    const height = parseInt(ref.style.height);

    const updated = localOverlays.map(overlay =>
      overlay.id === id
        ? { ...overlay, width, height, position_x: position.x, position_y: position.y }
        : overlay
    );
    setLocalOverlays(updated);
    onOverlaysChange(updated);

    const { error } = await supabase
      .from('overlays')
      .update({ width, height, position_x: position.x, position_y: position.y })
      .eq('id', id);

    if (error) {
      toast.error("Failed to update overlay size");
    }
  };

  const handleToggleVisibility = async (id: string) => {
    const overlay = localOverlays.find(o => o.id === id);
    if (!overlay) return;

    const updated = localOverlays.map(o =>
      o.id === id ? { ...o, visible: !o.visible } : o
    );
    setLocalOverlays(updated);
    onOverlaysChange(updated);

    const { error } = await supabase
      .from('overlays')
      .update({ visible: !overlay.visible })
      .eq('id', id);

    if (error) {
      toast.error("Failed to toggle overlay visibility");
    }
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase
      .from('overlays')
      .delete()
      .eq('id', id);

    if (error) {
      toast.error("Failed to delete overlay");
      return;
    }

    const updated = localOverlays.filter(o => o.id !== id);
    setLocalOverlays(updated);
    onOverlaysChange(updated);
    toast.success("Overlay deleted");
  };

  return (
    <div className="space-y-4">
      <Card className="relative bg-black border-primary/20 aspect-video overflow-hidden">
        <div className="absolute inset-0">
          {localOverlays
            .filter(overlay => overlay.visible)
            .map(overlay => (
              <Rnd
                key={overlay.id}
                default={{
                  x: overlay.position_x,
                  y: overlay.position_y,
                  width: overlay.width,
                  height: overlay.height,
                }}
                minWidth={50}
                minHeight={30}
                bounds="parent"
                onDragStop={(e, d) => void handleDragStop(overlay.id, d)}
                onResizeStop={(e, direction, ref, delta, position) =>
                  void handleResizeStop(overlay.id, ref, position)
                }
                className="border-2 border-primary/50 rounded"
              >
                <div
                  className="w-full h-full flex items-center justify-center cursor-move"
                  style={{
                    backgroundColor: overlay.type === "text" ? overlay.background_color : "transparent",
                  }}
                >
                  {overlay.type === "text" ? (
                    <p
                      style={{
                        color: overlay.color,
                        fontSize: `${overlay.font_size}px`,
                      }}
                      className="font-bold text-center px-2"
                    >
                      {overlay.content}
                    </p>
                  ) : (
                    <img
                      src={overlay.content}
                      alt={overlay.name}
                      className="w-full h-full object-contain"
                    />
                  )}
                  <GripVertical className="absolute top-1 right-1 w-4 h-4 text-primary opacity-70" />
                </div>
              </Rnd>
            ))}
        </div>
      </Card>

      <div className="grid gap-2">
        {localOverlays.map(overlay => (
          <Card key={overlay.id} className="p-3 border-primary/20">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex flex-col">
                  <span className="font-medium text-sm">{overlay.name}</span>
                  <span className="text-xs text-muted-foreground">
                    {overlay.type === "text" ? "Text" : "Logo"} • {overlay.width}x{overlay.height}
                  </span>
                </div>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  size="icon"
                  onClick={() => void handleToggleVisibility(overlay.id)}
                >
                  {overlay.visible ? (
                    <Eye className="w-4 h-4" />
                  ) : (
                    <EyeOff className="w-4 h-4" />
                  )}
                </Button>
                <Button
                  variant="destructive"
                  size="icon"
                  onClick={() => void handleDelete(overlay.id)}
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
};