import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Layout from "@/components/Layout";
import LoadingSpinner from "@/components/LoadingSpinner";
import { Button } from "@/components/ui/button";
import { Upload, Image as ImageIcon, Video, Trash2, AlertCircle, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { mediaAPI, brandAPI } from "@/services/api";

export default function MediaLibraryPage() {
  const [media, setMedia] = useState([]);
  const [brands, setBrands] = useState([]);
  const [selectedBrand, setSelectedBrand] = useState("");
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      let mediaData = [];
      let brandsData = [];
      
      try {
        const mediaRes = await mediaAPI.getAll();
        mediaData = mediaRes.data || [];
      } catch (e) {
        console.log("Media fetch failed, using empty state");
      }
      
      try {
        const brandsRes = await brandAPI.getAll();
        brandsData = brandsRes.data || [];
      } catch (e) {
        console.log("Brands fetch failed, using empty state");
      }
      
      setMedia(mediaData);
      setBrands(brandsData);
      if (brandsData.length > 0) {
        setSelectedBrand(brandsData[0].id);
      }
    } catch (error) {
      console.error("Failed to load media:", error);
      setMedia([]);
      setBrands([]);
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!selectedBrand) {
      toast.error("Please select a café first");
      return;
    }

    if (file.size > 5000000) {
      toast.error("File size must be less than 5MB");
      return;
    }

    setUploading(true);
    try {
      const base64Data = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (event) => resolve(event.target.result);
        reader.onerror = () => reject(new Error("File read failed"));
        reader.readAsDataURL(file);
      });

      const fileType = file.type.startsWith("image") ? "image" : file.type.startsWith("video") ? "video" : "other";

      await mediaAPI.upload({
        file_name: file.name,
        file_data: base64Data,
        file_type: fileType,
        brand_id: selectedBrand
      });

      toast.success("Media uploaded successfully!");
      loadData();
    } catch (error) {
      console.error("Failed to upload:", error);
      toast.error("Failed to upload media");
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (mediaId) => {
    if (!confirm("Are you sure you want to delete this media?")) return;

    try {
      await mediaAPI.delete(mediaId);
      toast.success("Media deleted!");
      loadData();
    } catch (error) {
      console.error("Failed to delete:", error);
      toast.error("Failed to delete media");
    }
  };

  if (loading) {
    return (
      <Layout>
        <LoadingSpinner message="Loading media library..." />
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="p-8">
        <div className="mb-8 flex justify-between items-center">
          <div>
            <h1 className="text-4xl font-bold font-outfit text-slate-900 mb-2">Media Library</h1>
            <p className="text-lg text-slate-600">Upload and manage your café assets</p>
          </div>
          <div className="flex items-center gap-4">
            {brands.length > 0 && (
              <select
                value={selectedBrand}
                onChange={(e) => setSelectedBrand(e.target.value)}
                className="rounded-xl border-slate-200 bg-white px-4 py-3"
                disabled={uploading}
              >
                {brands.map((brand) => (
                  <option key={brand.id} value={brand.id}>
                    {brand.name}
                  </option>
                ))}
              </select>
            )}
            <label htmlFor="file-upload">
              <Button
                data-testid="upload-media-btn"
                disabled={uploading || !selectedBrand}
                className="rounded-full px-8 py-3 bg-indigo-600 text-white font-semibold shadow-lg shadow-indigo-500/25 hover:scale-105 transition-all duration-200"
                onClick={() => document.getElementById("file-upload").click()}
              >
                {uploading ? (
                  <>
                    <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                    Uploading...
                  </>
                ) : (
                  <>
                    <Upload className="w-5 h-5 mr-2" />
                    Upload Media
                  </>
                )}
              </Button>
              <input
                id="file-upload"
                type="file"
                accept="image/*,video/*"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>
          </div>
        </div>

        {media.length > 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {media.map((item) => (
              <div
                key={item.id}
                data-testid={`media-item-${item.id}`}
                className="bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-shadow overflow-hidden group"
              >
                <div className="aspect-square bg-slate-100 relative">
                  {item.type === "image" ? (
                    <img
                      src={item.url}
                      alt={item.name}
                      className="w-full h-full object-cover"
                    />
                  ) : item.type === "video" ? (
                    <video src={item.url} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <ImageIcon className="w-12 h-12 text-slate-300" />
                    </div>
                  )}
                  <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Button
                      data-testid={`delete-media-btn-${item.id}`}
                      onClick={() => handleDelete(item.id)}
                      variant="destructive"
                      size="sm"
                      className="rounded-lg"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
                <div className="p-4">
                  <p className="text-sm font-medium text-slate-900 truncate">{item.name}</p>
                  <p className="text-xs text-slate-500 capitalize">{item.type}</p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-12 text-center">
            <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-gradient-to-br from-indigo-100 to-purple-100 flex items-center justify-center">
              <ImageIcon className="w-12 h-12 text-indigo-600" />
            </div>
            <h2 className="text-2xl font-semibold font-outfit text-slate-900 mb-2">No media yet</h2>
            <p className="text-slate-600 mb-6">Upload logos, images, and videos to use in your café content</p>
            <label htmlFor="file-upload-empty">
              <Button
                onClick={() => document.getElementById("file-upload-empty").click()}
                className="rounded-full px-8 py-3"
              >
                Upload Your First Asset
              </Button>
              <input
                id="file-upload-empty"
                type="file"
                accept="image/*,video/*"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>
          </div>
        )}
      </div>
    </Layout>
  );
}
