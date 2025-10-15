import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plus } from "lucide-react";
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

interface OverlayEditorProps {
  onOverlayCreate: (overlay: Overlay) => void;
}

export const OverlayEditor = ({ onOverlayCreate }: OverlayEditorProps) => {
  const [overlayType, setOverlayType] = useState<"logo" | "text">("text");
  const [name, setName] = useState("");
  const [content, setContent] = useState("");
  const [fontSize, setFontSize] = useState(24);
  const [color, setColor] = useState("#ffffff");
  const [backgroundColor, setBackgroundColor] = useState("#000000");

  const handleCreate = async () => {
    if (!name || !content) {
      toast.error("Please fill in all required fields");
      return;
    }

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      toast.error("You must be logged in");
      return;
    }

    const newOverlay = {
      user_id: user.id,
      name,
      type: overlayType,
      content,
      position_x: 50,
      position_y: 50,
      width: overlayType === "text" ? 200 : 100,
      height: overlayType === "text" ? 50 : 100,
      font_size: overlayType === "text" ? fontSize : null,
      color: overlayType === "text" ? color : null,
      background_color: overlayType === "text" ? backgroundColor : null,
      z_index: 1,
      visible: true,
    };

    const { data, error } = await supabase
      .from('overlays')
      .insert(newOverlay)
      .select()
      .single();

    if (error) {
      toast.error("Failed to create overlay");
      console.error(error);
      return;
    }

    toast.success("Overlay created successfully");
    onOverlayCreate(data as Overlay);
    
    // Reset form
    setName("");
    setContent("");
    setFontSize(24);
  };

  return (
    <Card className="border-primary/20">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Plus className="w-5 h-5" />
          Create New Overlay
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label>Overlay Type</Label>
          <Select
            value={overlayType}
            onValueChange={(value) => setOverlayType(value as "logo" | "text")}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="text">Text</SelectItem>
              <SelectItem value="logo">Logo</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="name">Overlay Name</Label>
          <Input
            id="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="My Overlay"
          />
        </div>

        <Tabs value={overlayType} className="w-full">
          <TabsContent value="text" className="space-y-4 mt-4">
            <div className="space-y-2">
              <Label htmlFor="text-content">Text Content</Label>
              <Input
                id="text-content"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Enter your text"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="font-size">Font Size: {fontSize}px</Label>
              <input
                id="font-size"
                type="range"
                min="12"
                max="72"
                value={fontSize}
                onChange={(e) => setFontSize(parseInt(e.target.value))}
                className="w-full accent-primary"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="text-color">Text Color</Label>
                <div className="flex gap-2">
                  <input
                    id="text-color"
                    type="color"
                    value={color}
                    onChange={(e) => setColor(e.target.value)}
                    className="w-12 h-10 rounded border border-input cursor-pointer"
                  />
                  <Input
                    value={color}
                    onChange={(e) => setColor(e.target.value)}
                    placeholder="#ffffff"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="bg-color">Background Color</Label>
                <div className="flex gap-2">
                  <input
                    id="bg-color"
                    type="color"
                    value={backgroundColor}
                    onChange={(e) => setBackgroundColor(e.target.value)}
                    className="w-12 h-10 rounded border border-input cursor-pointer"
                  />
                  <Input
                    value={backgroundColor}
                    onChange={(e) => setBackgroundColor(e.target.value)}
                    placeholder="#000000"
                  />
                </div>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="logo" className="space-y-4 mt-4">
            <div className="space-y-2">
              <Label htmlFor="logo-url">Logo URL</Label>
              <Input
                id="logo-url"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="https://example.com/logo.png"
              />
            </div>
          </TabsContent>
        </Tabs>

        <Button onClick={handleCreate} className="w-full">
          <Plus className="w-4 h-4 mr-2" />
          Create Overlay
        </Button>
      </CardContent>
    </Card>
  );
};