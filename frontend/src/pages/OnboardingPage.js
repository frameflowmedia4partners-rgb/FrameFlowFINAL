import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Upload,
  Image as ImageIcon,
  Building2,
  Link2,
  CheckCircle,
  Loader2,
  ArrowRight,
  ArrowLeft,
  Palette,
  Globe,
  Instagram,
  Search,
  UtensilsCrossed,
} from "lucide-react";
import { toast } from "sonner";
import api from "@/services/api";

function FrameflowLogo({ className = "w-10 h-10" }) {
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="logo-gradient-onboarding" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#6366f1" />
          <stop offset="50%" stopColor="#a855f7" />
          <stop offset="100%" stopColor="#ec4899" />
        </linearGradient>
      </defs>
      <rect x="4" y="4" width="56" height="56" rx="16" fill="url(#logo-gradient-onboarding)" />
      <path d="M20 24h24M20 32h18M20 40h22" stroke="white" strokeWidth="3" strokeLinecap="round" />
      <circle cx="44" cy="40" r="6" fill="white" fillOpacity="0.9" />
    </svg>
  );
}

export default function OnboardingPage() {
  const navigate = useNavigate();
  const { user, updateUser } = useAuth();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);

  // Step 1: Brand Assets
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState(null);
  const [sampleImages, setSampleImages] = useState([]);
  const [samplePreviews, setSamplePreviews] = useState([]);
  const [brandDNA, setBrandDNA] = useState(null);

  // Step 2: Business Info + Menu Scraping
  const [businessInfo, setBusinessInfo] = useState({
    business_name: user?.full_name || "",
    tagline: "",
    phone: "",
    address: "",
    website_url: "",
    zomato_url: "",
    swiggy_url: "",
  });
  const [urlType, setUrlType] = useState("zomato"); // "zomato" | "swiggy" | "website"
  const [scrapingMenu, setScrapingMenu] = useState(false);
  const [scrapedMenu, setScrapedMenu] = useState([]);
  const [menuScanned, setMenuScanned] = useState(false);

  // Step 3: Meta Connection
  const [metaConnected, setMetaConnected] = useState(false);
  const [metaAccounts, setMetaAccounts] = useState([]);

  const steps = [
    { num: 1, label: "Brand Assets", icon: ImageIcon },
    { num: 2, label: "Business Info", icon: Building2 },
    { num: 3, label: "Connect Meta", icon: Link2 },
    { num: 4, label: "Confirmation", icon: CheckCircle },
  ];

  useEffect(() => {
    checkMetaStatus();
  }, []);

  const checkMetaStatus = async () => {
    try {
      const response = await api.get("/integrations/status");
      if (response.data.instagram?.connected) {
        setMetaConnected(true);
        setMetaAccounts(response.data.instagram.accounts || []);
      }
    } catch (error) {
      console.error("Failed to check meta status:", error);
    }
  };

  const handleLogoUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      setLogoFile(file);
      const reader = new FileReader();
      reader.onloadend = () => setLogoPreview(reader.result);
      reader.readAsDataURL(file);
    }
  };

  const handleSampleImagesUpload = (e) => {
    const files = Array.from(e.target.files).slice(0, 5);
    setSampleImages(files);
    const previews = [];
    files.forEach((file) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        previews.push(reader.result);
        if (previews.length === files.length) setSamplePreviews([...previews]);
      };
      reader.readAsDataURL(file);
    });
  };

  const handleStep1Submit = async () => {
    setLoading(true);
    try {
      const response = await api.post("/onboarding/brand-assets", {
        logo_url: logoPreview,
        sample_images: samplePreviews,
      });
      setBrandDNA(response.data.brand_dna);
      toast.success("Brand assets saved!");
      setStep(2);
    } catch (error) {
      toast.error("Failed to save brand assets");
    } finally {
      setLoading(false);
    }
  };

  // Scan menu from Zomato or Swiggy
  const handleScanMenu = async () => {
    const url =
      urlType === "zomato"
        ? businessInfo.zomato_url
        : urlType === "swiggy"
        ? businessInfo.swiggy_url
        : businessInfo.website_url;

    if (!url) {
      toast.error(`Please enter your ${urlType} URL first`);
      return;
    }

    setScrapingMenu(true);
    try {
      let response;
      if (urlType === "zomato") {
        response = await api.post(`/scrape-zomato?url=${encodeURIComponent(url)}`);
      } else if (urlType === "swiggy") {
        response = await api.post(`/scrape-swiggy?url=${encodeURIComponent(url)}`);
      } else {
        response = await api.post(`/scrape-website?url=${encodeURIComponent(url)}`);
      }

      if (response.data.products && response.data.products.length > 0) {
        setScrapedMenu(response.data.products);
        setMenuScanned(true);
        toast.success(`Found ${response.data.products.length} menu items! 🎉`);
      } else if (response.data.count === 0) {
        toast.info("No menu items found. You can add them manually in Brand DNA later.");
        setMenuScanned(true);
      } else {
        toast.info("Couldn't extract menu automatically. You can add items manually later.");
        setMenuScanned(true);
      }
    } catch (error) {
      console.error("Scan error:", error);
      toast.error("Failed to scan menu. Try a different URL or skip.");
      setMenuScanned(true);
    } finally {
      setScrapingMenu(false);
    }
  };

  const handleStep2Submit = async () => {
    if (!businessInfo.business_name) {
      toast.error("Please enter your business name");
      return;
    }

    setLoading(true);
    try {
      // Save business info
      await api.post("/onboarding/business-info", {
        business_name: businessInfo.business_name,
        tagline: businessInfo.tagline,
        phone: businessInfo.phone,
        address: businessInfo.address,
        website_url: businessInfo.website_url,
        zomato_url: businessInfo.zomato_url,
        swiggy_url: businessInfo.swiggy_url,
      });

      toast.success("Business info saved!");
      setStep(3);
    } catch (error) {
      toast.error("Failed to save business info");
    } finally {
      setLoading(false);
    }
  };

  const handleConnectMeta = async () => {
    try {
      const response = await api.get("/integrations/meta/oauth-url");
      if (response.data.setup_required) {
        toast.error("Meta integration not configured yet. Contact admin.");
        return;
      }
      if (response.data.oauth_url) {
        window.location.href = response.data.oauth_url;
      }
    } catch (error) {
      toast.error("Failed to start Meta connection");
    }
  };

  const handleCompleteOnboarding = async () => {
    setLoading(true);
    try {
      await api.post("/onboarding/complete");
      updateUser({ onboarding_complete: true });
      toast.success("Welcome to Frameflow! 🚀");
      navigate("/dashboard", { replace: true });
    } catch (error) {
      toast.error("Failed to complete onboarding");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-100 px-8 py-4">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <FrameflowLogo className="w-10 h-10" />
            <span className="text-xl font-bold font-outfit text-slate-900">Frameflow</span>
          </div>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-8 py-12">
        {/* Progress Bar */}
        <div className="mb-12">
          <div className="flex items-center justify-between">
            {steps.map((s, i) => (
              <div key={s.num} className="flex items-center">
                <div
                  className={`flex items-center justify-center w-12 h-12 rounded-full border-2 transition-all ${
                    step >= s.num
                      ? "bg-indigo-600 border-indigo-600 text-white"
                      : "border-slate-300 text-slate-400"
                  }`}
                >
                  {step > s.num ? <CheckCircle className="w-6 h-6" /> : <s.icon className="w-6 h-6" />}
                </div>
                {i < steps.length - 1 && (
                  <div className={`w-24 h-1 mx-2 transition-all ${step > s.num ? "bg-indigo-600" : "bg-slate-200"}`} />
                )}
              </div>
            ))}
          </div>
          <div className="flex justify-between mt-2">
            {steps.map((s) => (
              <span key={s.num} className={`text-sm ${step >= s.num ? "text-indigo-600 font-medium" : "text-slate-400"}`}>
                {s.label}
              </span>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-8">

          {/* ───── STEP 1: Brand Assets ───── */}
          {step === 1 && (
            <div className="space-y-8">
              <div>
                <h2 className="text-2xl font-bold font-outfit text-slate-900 mb-2">Brand Assets</h2>
                <p className="text-slate-600">Upload your logo and sample posts so Frameflow learns your brand style</p>
              </div>

              {/* Logo */}
              <div>
                <Label className="text-sm font-semibold text-slate-700 mb-3 block">Logo (optional)</Label>
                <div className="flex items-center gap-4">
                  <label className="w-24 h-24 rounded-2xl border-2 border-dashed border-slate-300 hover:border-indigo-400 flex items-center justify-center cursor-pointer transition-colors overflow-hidden">
                    {logoPreview ? (
                      <img src={logoPreview} alt="Logo" className="w-full h-full object-cover" />
                    ) : (
                      <Upload className="w-8 h-8 text-slate-400" />
                    )}
                    <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
                  </label>
                  <div className="text-sm text-slate-500">Upload PNG, SVG, or JPG</div>
                </div>
              </div>

              {/* Sample Images */}
              <div>
                <Label className="text-sm font-semibold text-slate-700 mb-2 block">Sample Social Media Posts (optional)</Label>
                <p className="text-sm text-slate-500 mb-4">
                  Upload 3–5 past posts so Frameflow learns your brand colours and style.
                </p>
                <label className="block p-8 rounded-2xl border-2 border-dashed border-slate-300 hover:border-indigo-400 cursor-pointer transition-colors text-center">
                  <ImageIcon className="w-12 h-12 text-slate-400 mx-auto mb-3" />
                  <div className="text-slate-600 font-medium">Click to upload images</div>
                  <div className="text-sm text-slate-400">3–5 images recommended</div>
                  <input type="file" accept="image/*" multiple onChange={handleSampleImagesUpload} className="hidden" />
                </label>
                {samplePreviews.length > 0 && (
                  <div className="mt-4 flex gap-3 flex-wrap">
                    {samplePreviews.map((preview, i) => (
                      <img key={i} src={preview} alt={`Sample ${i + 1}`} className="w-20 h-20 rounded-xl object-cover border border-slate-200" />
                    ))}
                  </div>
                )}
              </div>

              <Button onClick={handleStep1Submit} disabled={loading} className="w-full rounded-xl py-6 bg-indigo-600">
                {loading ? (
                  <><Loader2 className="w-5 h-5 mr-2 animate-spin" />Saving...</>
                ) : (
                  <>Continue <ArrowRight className="w-5 h-5 ml-2" /></>
                )}
              </Button>
            </div>
          )}

          {/* ───── STEP 2: Business Info + Menu Scan ───── */}
          {step === 2 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold font-outfit text-slate-900 mb-2">Business Information</h2>
                <p className="text-slate-600">Tell us about your café and we'll auto-import your menu</p>
              </div>

              {/* Basic Info */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <Label>Business Name *</Label>
                  <Input
                    value={businessInfo.business_name}
                    onChange={(e) => setBusinessInfo({ ...businessInfo, business_name: e.target.value })}
                    placeholder="Urban Brew Café"
                    className="mt-2"
                  />
                </div>
                <div className="md:col-span-2">
                  <Label>Tagline</Label>
                  <Input
                    value={businessInfo.tagline}
                    onChange={(e) => setBusinessInfo({ ...businessInfo, tagline: e.target.value })}
                    placeholder="Where coffee meets comfort"
                    className="mt-2"
                  />
                </div>
                <div>
                  <Label>Phone Number</Label>
                  <Input
                    value={businessInfo.phone}
                    onChange={(e) => setBusinessInfo({ ...businessInfo, phone: e.target.value })}
                    placeholder="+91 98765 43210"
                    className="mt-2"
                  />
                </div>
                <div>
                  <Label>Full Address</Label>
                  <Input
                    value={businessInfo.address}
                    onChange={(e) => setBusinessInfo({ ...businessInfo, address: e.target.value })}
                    placeholder="123 Coffee Street, Mumbai"
                    className="mt-2"
                  />
                </div>
              </div>

              {/* Menu Import Section */}
              <div className="p-6 rounded-2xl bg-gradient-to-br from-indigo-50 to-purple-50 border border-indigo-100">
                <div className="flex items-center gap-2 mb-4">
                  <UtensilsCrossed className="w-5 h-5 text-indigo-600" />
                  <h3 className="font-semibold text-slate-900">Import Your Menu Automatically</h3>
                </div>
                <p className="text-sm text-slate-600 mb-4">
                  Paste your Zomato or Swiggy link and we'll scan your full menu — no manual entry needed!
                </p>

                {/* URL Type Selector */}
                <div className="flex gap-2 mb-4">
                  {["zomato", "swiggy", "website"].map((type) => (
                    <button
                      key={type}
                      onClick={() => setUrlType(type)}
                      className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                        urlType === type
                          ? "bg-indigo-600 text-white shadow-md"
                          : "bg-white border border-slate-200 text-slate-600 hover:border-indigo-300"
                      }`}
                    >
                      {type === "zomato" ? "🍽 Zomato" : type === "swiggy" ? "🛵 Swiggy" : "🌐 Website"}
                    </button>
                  ))}
                </div>

                {/* URL Input */}
                {urlType === "zomato" && (
                  <div className="flex gap-2">
                    <Input
                      value={businessInfo.zomato_url}
                      onChange={(e) => setBusinessInfo({ ...businessInfo, zomato_url: e.target.value })}
                      placeholder="https://zomato.com/your-restaurant"
                      className="flex-1 bg-white"
                    />
                    <Button
                      onClick={handleScanMenu}
                      disabled={scrapingMenu || !businessInfo.zomato_url}
                      className="bg-indigo-600 rounded-xl px-6"
                    >
                      {scrapingMenu ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                    </Button>
                  </div>
                )}
                {urlType === "swiggy" && (
                  <div className="flex gap-2">
                    <Input
                      value={businessInfo.swiggy_url}
                      onChange={(e) => setBusinessInfo({ ...businessInfo, swiggy_url: e.target.value })}
                      placeholder="https://swiggy.com/restaurants/your-restaurant"
                      className="flex-1 bg-white"
                    />
                    <Button
                      onClick={handleScanMenu}
                      disabled={scrapingMenu || !businessInfo.swiggy_url}
                      className="bg-orange-500 rounded-xl px-6"
                    >
                      {scrapingMenu ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                    </Button>
                  </div>
                )}
                {urlType === "website" && (
                  <div className="flex gap-2">
                    <Input
                      value={businessInfo.website_url}
                      onChange={(e) => setBusinessInfo({ ...businessInfo, website_url: e.target.value })}
                      placeholder="https://yourcafe.com"
                      className="flex-1 bg-white"
                    />
                    <Button
                      onClick={handleScanMenu}
                      disabled={scrapingMenu || !businessInfo.website_url}
                      className="bg-slate-700 rounded-xl px-6"
                    >
                      {scrapingMenu ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                    </Button>
                  </div>
                )}

                {scrapingMenu && (
                  <div className="mt-4 flex items-center gap-3 text-indigo-600">
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span className="text-sm">Scanning your menu... this may take a moment</span>
                  </div>
                )}

                {/* Scanned Menu Preview */}
                {scrapedMenu.length > 0 && (
                  <div className="mt-4">
                    <div className="flex items-center gap-2 mb-3">
                      <CheckCircle className="w-5 h-5 text-green-600" />
                      <span className="text-sm font-semibold text-green-700">{scrapedMenu.length} menu items found!</span>
                    </div>
                    <div className="max-h-48 overflow-y-auto space-y-2">
                      {scrapedMenu.map((item, i) => (
                        <div key={i} className="flex items-center gap-3 p-3 bg-white rounded-xl border border-slate-100">
                          {item.image_url ? (
                            <img src={item.image_url} alt={item.name} className="w-10 h-10 rounded-lg object-cover flex-shrink-0" onError={(e) => e.target.style.display='none'} />
                          ) : (
                            <div className="w-10 h-10 rounded-lg bg-indigo-100 flex items-center justify-center flex-shrink-0">
                              <UtensilsCrossed className="w-5 h-5 text-indigo-500" />
                            </div>
                          )}
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-slate-900 truncate">{item.name}</p>
                            {item.price && <p className="text-xs text-slate-500">{item.price}</p>}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {menuScanned && scrapedMenu.length === 0 && (
                  <div className="mt-3 p-3 bg-amber-50 rounded-xl border border-amber-100">
                    <p className="text-sm text-amber-700">
                      Couldn't auto-import menu items. You can add them manually in Brand DNA after setup.
                    </p>
                  </div>
                )}
              </div>

              <div className="flex gap-3">
                <Button variant="outline" onClick={() => setStep(1)} className="flex-1 rounded-xl py-6">
                  <ArrowLeft className="w-5 h-5 mr-2" /> Back
                </Button>
                <Button
                  onClick={handleStep2Submit}
                  disabled={loading || !businessInfo.business_name}
                  className="flex-1 rounded-xl py-6 bg-indigo-600"
                >
                  {loading ? (
                    <><Loader2 className="w-5 h-5 mr-2 animate-spin" />Saving...</>
                  ) : (
                    <>Continue <ArrowRight className="w-5 h-5 ml-2" /></>
                  )}
                </Button>
              </div>
            </div>
          )}

          {/* ───── STEP 3: Connect Meta ───── */}
          {step === 3 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold font-outfit text-slate-900 mb-2">Connect Facebook & Instagram</h2>
                <p className="text-slate-600">Connect to publish content and view analytics. You can skip and do this later.</p>
              </div>

              {metaConnected ? (
                <div className="p-6 rounded-2xl bg-green-50 border border-green-100">
                  <div className="flex items-center gap-3 text-green-700 mb-4">
                    <CheckCircle className="w-6 h-6" />
                    <span className="font-semibold">Connected</span>
                  </div>
                  {metaAccounts.map((account, i) => (
                    <div key={i} className="flex items-center gap-3 p-3 rounded-xl bg-white border border-green-200">
                      {account.profile_picture_url ? (
                        <img src={account.profile_picture_url} alt="" className="w-12 h-12 rounded-full" />
                      ) : (
                        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-pink-500 to-purple-500" />
                      )}
                      <div>
                        <div className="font-medium text-slate-900">@{account.username}</div>
                        <div className="text-sm text-slate-500">{account.followers_count?.toLocaleString()} followers</div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <button
                  onClick={handleConnectMeta}
                  className="w-full p-6 rounded-2xl border-2 border-slate-200 hover:border-indigo-400 transition-all flex items-center gap-4"
                >
                  <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-pink-500 via-purple-500 to-indigo-500 flex items-center justify-center">
                    <Instagram className="w-7 h-7 text-white" />
                  </div>
                  <div className="text-left flex-1">
                    <div className="font-semibold text-slate-900">Connect Facebook & Instagram</div>
                    <div className="text-sm text-slate-500">Sign in with your Meta account</div>
                  </div>
                  <ArrowRight className="w-5 h-5 text-slate-400" />
                </button>
              )}

              <div className="flex gap-3">
                <Button variant="outline" onClick={() => setStep(2)} className="flex-1 rounded-xl py-6">
                  <ArrowLeft className="w-5 h-5 mr-2" /> Back
                </Button>
                <Button onClick={() => setStep(4)} className="flex-1 rounded-xl py-6 bg-indigo-600">
                  {metaConnected ? "Continue" : "Skip for now"} <ArrowRight className="w-5 h-5 ml-2" />
                </Button>
              </div>
            </div>
          )}

          {/* ───── STEP 4: Confirmation ───── */}
          {step === 4 && (
            <div className="space-y-6">
              <div className="text-center">
                <div className="w-20 h-20 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-4">
                  <CheckCircle className="w-10 h-10 text-green-600" />
                </div>
                <h2 className="text-2xl font-bold font-outfit text-slate-900 mb-2">You're All Set! 🎉</h2>
                <p className="text-slate-600">Review your details and open your dashboard</p>
              </div>

              <div className="p-6 rounded-2xl bg-slate-50 border border-slate-100 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {logoPreview && (
                    <div className="flex items-center gap-4">
                      <img src={logoPreview} alt="Logo" className="w-16 h-16 rounded-xl object-cover" />
                      <div>
                        <div className="text-xs text-slate-500">Logo</div>
                        <div className="font-medium text-slate-900">Uploaded ✓</div>
                      </div>
                    </div>
                  )}
                  <div>
                    <div className="text-xs text-slate-500">Business Name</div>
                    <div className="font-medium text-slate-900">{businessInfo.business_name || "—"}</div>
                  </div>
                  {businessInfo.phone && (
                    <div>
                      <div className="text-xs text-slate-500">Phone</div>
                      <div className="font-medium text-slate-900">{businessInfo.phone}</div>
                    </div>
                  )}
                  {businessInfo.address && (
                    <div className="md:col-span-2">
                      <div className="text-xs text-slate-500">Address</div>
                      <div className="font-medium text-slate-900">{businessInfo.address}</div>
                    </div>
                  )}
                  {businessInfo.zomato_url && (
                    <div>
                      <div className="text-xs text-slate-500">Zomato</div>
                      <div className="font-medium text-slate-900 truncate">Linked ✓</div>
                    </div>
                  )}
                  {businessInfo.swiggy_url && (
                    <div>
                      <div className="text-xs text-slate-500">Swiggy</div>
                      <div className="font-medium text-slate-900 truncate">Linked ✓</div>
                    </div>
                  )}
                </div>

                {scrapedMenu.length > 0 && (
                  <div className="pt-4 border-t border-slate-200">
                    <div className="flex items-center gap-2 mb-2">
                      <UtensilsCrossed className="w-4 h-4 text-indigo-600" />
                      <span className="text-sm font-semibold text-indigo-700">{scrapedMenu.length} menu items imported</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {scrapedMenu.slice(0, 6).map((item, i) => (
                        <span key={i} className="px-3 py-1 bg-indigo-100 text-indigo-700 rounded-full text-xs font-medium">
                          {item.name}
                        </span>
                      ))}
                      {scrapedMenu.length > 6 && (
                        <span className="px-3 py-1 bg-slate-100 text-slate-600 rounded-full text-xs">
                          +{scrapedMenu.length - 6} more
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className={`p-4 rounded-xl ${metaConnected ? "bg-green-50 border border-green-100" : "bg-amber-50 border border-amber-100"}`}>
                <div className="flex items-center gap-2">
                  {metaConnected ? (
                    <><CheckCircle className="w-5 h-5 text-green-600" /><span className="font-medium text-green-800">Meta Connected ✓</span></>
                  ) : (
                    <><Instagram className="w-5 h-5 text-amber-600" /><span className="font-medium text-amber-800">Meta not connected — connect later from Settings</span></>
                  )}
                </div>
              </div>

              <div className="flex gap-3">
                <Button variant="outline" onClick={() => setStep(3)} className="flex-1 rounded-xl py-6">
                  <ArrowLeft className="w-5 h-5 mr-2" /> Back
                </Button>
                <Button
                  onClick={handleCompleteOnboarding}
                  disabled={loading}
                  className="flex-1 rounded-xl py-6 bg-gradient-to-r from-indigo-600 to-purple-600"
                >
                  {loading ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <>Open My Dashboard <ArrowRight className="w-5 h-5 ml-2" /></>
                  )}
                </Button>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
