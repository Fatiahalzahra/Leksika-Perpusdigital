import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import Navbar from "@/components/Navbar";
import Index from "./pages/Index.tsx";
import Catalog from "./pages/Catalog.tsx";
import Dashboard from "./pages/Dashboard.tsx";
import Reader from "./pages/Reader.tsx";
import Login from "./pages/Login.tsx";
import Admin from "./pages/Admin.tsx";
import PinjamFisik from "./pages/PinjamFisik.tsx";
import JelajahPerpus from "./pages/JelajahPerpus.tsx";
import JualBuku from "./pages/JualBuku.tsx";
import SpotifyCallback from "./pages/SpotifyCallback.tsx";
import NotFound from "./pages/NotFound.tsx";
import AmbientSound from "@/components/AmbientSound";
import OnboardingWizard from "@/components/OnboardingWizard";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Sonner position="top-center" richColors closeButton />
      <Toaster />
      <BrowserRouter>
        <Navbar />
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/catalog" element={<Catalog />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/reader/:id" element={<Reader />} />
          {/* PERBAIKAN DI SINI: Hapus book={undefined} */}
          <Route path="/admin" element={<Admin />} /> 
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Login />} />
          <Route path="/pinjam-fisik" element={<PinjamFisik />} />
          <Route path="/jelajah-perpus" element={<JelajahPerpus />} />
          <Route path="/jual-buku" element={<JualBuku />} />
          <Route path="/spotify-callback" element={<SpotifyCallback />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
        <AmbientSound />
        <OnboardingWizard />
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;