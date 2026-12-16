"use client";

import { useEffect, useState } from "react";
import {
  HiOutlinePlus,
  HiOutlineTrash,
  HiOutlinePencilSquare,
  HiOutlinePhoto,
  HiOutlineFilm,
  HiOutlineCheck,
  HiOutlineXMark,
} from "react-icons/hi2";
import {
  GENERIC_CAR_PLACEHOLDER,
  fetchUsadosFromSupabase,
  loadUsadosSlides,
  loadUsadosVehiculos,
  saveUsadosSlides,
  saveUsadosToSupabase,
  saveUsadosVehiculos,
  type UsadoCarouselSlide,
  type UsadoMediaItem,
  type VehiculoUsado,
} from "@/lib/di-lorenzo-usados";
import type { FichaTecnicaItem } from "@/data/di-lorenzo-vehiculos";

function compressImageFile(file: File, maxWidth = 1200, quality = 0.8): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Error leyendo imagen"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Error cargando imagen"));
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Error leyendo archivo"));
    reader.onload = () => resolve(String(reader.result));
    reader.readAsDataURL(file);
  });
}

const EMPTY_CAR: VehiculoUsado = {
  id: "",
  nombre: "",
  descripcion: "",
  fotoPrincipal: GENERIC_CAR_PLACEHOLDER,
  media: [],
  fichaTecnica: [
    { label: "Año", value: "" },
    { label: "Kilometraje", value: "" },
    { label: "Motor", value: "" },
    { label: "Transmisión", value: "" },
  ],
};

export default function PanelUsadosPage() {
  const [tab, setTab] = useState<"autos" | "carrusel">("autos");
  const [vehiculos, setVehiculos] = useState<VehiculoUsado[]>([]);
  const [slides, setSlides] = useState<UsadoCarouselSlide[]>([]);
  const [editingCar, setEditingCar] = useState<VehiculoUsado | null>(null);
  const [isNewCar, setIsNewCar] = useState(false);
  const [newMediaUrl, setNewMediaUrl] = useState("");
  const [newMediaType, setNewMediaType] = useState<"image" | "video">("image");
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    setVehiculos(loadUsadosVehiculos());
    setSlides(loadUsadosSlides());
    void fetchUsadosFromSupabase().then((remote) => {
      if (remote) {
        setVehiculos(remote.vehiculos);
        setSlides(remote.slides);
      }
    });
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const handleStartNew = () => {
    setIsNewCar(true);
    setEditingCar({
      ...EMPTY_CAR,
      id: `usado-${Date.now()}`,
      fichaTecnica: EMPTY_CAR.fichaTecnica.map((f) => ({ ...f })),
    });
    setNewMediaUrl("");
  };

  const handleEditCar = (car: VehiculoUsado) => {
    setIsNewCar(false);
    setEditingCar({
      ...car,
      media: [...car.media],
      fichaTecnica: car.fichaTecnica.map((f) => ({ ...f })),
    });
    setNewMediaUrl("");
  };

  const handleDeleteCar = (id: string, nombre: string) => {
    if (!window.confirm(`¿Eliminar "${nombre}"?`)) return;
    const updated = vehiculos.filter((v) => v.id !== id);
    setVehiculos(updated);
    saveUsadosVehiculos(updated);
    void saveUsadosToSupabase(updated, slides);
    showToast("Vehículo eliminado");
  };

  const handleSaveCar = () => {
    if (!editingCar) return;
    if (!editingCar.nombre.trim()) {
      alert("Poné el nombre del vehículo.");
      return;
    }

    const cleanedFicha = editingCar.fichaTecnica.filter(
      (f) => f.label.trim() !== "" || f.value.trim() !== ""
    );

    const carToSave: VehiculoUsado = {
      ...editingCar,
      nombre: editingCar.nombre.trim(),
      descripcion: editingCar.descripcion.trim(),
      fotoPrincipal: editingCar.fotoPrincipal.trim() || GENERIC_CAR_PLACEHOLDER,
      fichaTecnica: cleanedFicha,
    };

    const updated = isNewCar
      ? [carToSave, ...vehiculos]
      : vehiculos.map((v) => (v.id === carToSave.id ? carToSave : v));

    setVehiculos(updated);
    saveUsadosVehiculos(updated);
    void saveUsadosToSupabase(updated, slides);
    setEditingCar(null);
    showToast(isNewCar ? "Vehículo agregado" : "Cambios guardados");
  };

  const handleMainPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editingCar) return;
    const dataUrl = await compressImageFile(file);
    setEditingCar({ ...editingCar, fotoPrincipal: dataUrl });
  };

  const handleGalleryUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0 || !editingCar) return;
    const added: UsadoMediaItem[] = [];
    for (const file of Array.from(files)) {
      if (file.type.startsWith("video/")) {
        const url = await readFileAsDataUrl(file);
        added.push({ type: "video", url });
      } else {
        const url = await compressImageFile(file);
        added.push({ type: "image", url });
      }
    }
    setEditingCar({ ...editingCar, media: [...editingCar.media, ...added] });
    e.target.value = "";
  };

  const handleAddMediaUrl = () => {
    if (!editingCar || !newMediaUrl.trim()) return;
    setEditingCar({
      ...editingCar,
      media: [...editingCar.media, { type: newMediaType, url: newMediaUrl.trim() }],
    });
    setNewMediaUrl("");
  };

  const handleRemoveMedia = (idx: number) => {
    if (!editingCar) return;
    setEditingCar({
      ...editingCar,
      media: editingCar.media.filter((_, i) => i !== idx),
    });
  };

  const handleFichaChange = (
    idx: number,
    field: keyof FichaTecnicaItem,
    val: string
  ) => {
    if (!editingCar) return;
    const next = editingCar.fichaTecnica.map((item, i) =>
      i === idx ? { ...item, [field]: val } : item
    );
    setEditingCar({ ...editingCar, fichaTecnica: next });
  };

  const handleAddFichaRow = () => {
    if (!editingCar) return;
    setEditingCar({
      ...editingCar,
      fichaTecnica: [...editingCar.fichaTecnica, { label: "", value: "" }],
    });
  };

  const handleRemoveFichaRow = (idx: number) => {
    if (!editingCar) return;
    setEditingCar({
      ...editingCar,
      fichaTecnica: editingCar.fichaTecnica.filter((_, i) => i !== idx),
    });
  };

  // Carrusel principal handlers
  const handleAddSlide = () => {
    const next = [
      ...slides,
      {
        id: `slide-${Date.now()}`,
        titulo: "Nuevo destacado",
        subtitulo: "Descripción breve",
        image: GENERIC_CAR_PLACEHOLDER,
      },
    ];
    setSlides(next);
    saveUsadosSlides(next);
    void saveUsadosToSupabase(vehiculos, next);
  };

  const handleUpdateSlide = (
    id: string,
    patch: Partial<UsadoCarouselSlide>
  ) => {
    const next = slides.map((s) => (s.id === id ? { ...s, ...patch } : s));
    setSlides(next);
    saveUsadosSlides(next);
    void saveUsadosToSupabase(vehiculos, next);
  };

  const handleDeleteSlide = (id: string) => {
    const next = slides.filter((s) => s.id !== id);
    setSlides(next);
    saveUsadosSlides(next);
    void saveUsadosToSupabase(vehiculos, next);
    showToast("Slide eliminado");
  };

  return (
    <main className="min-h-screen bg-[#060606] text-white px-4 sm:px-8 py-8">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-white/10 pb-5">
          <div>
            <p className="text-[11px] uppercase tracking-[0.22em] text-slate-400 font-semibold">
              Di Lo Center · Administración
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white mt-1">
              Panel de Autos Usados
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTab("autos")}
              className={`px-4 py-2 rounded-full text-xs font-semibold transition-colors ${
                tab === "autos"
                  ? "bg-white text-black"
                  : "bg-white/5 text-slate-300 hover:bg-white/10 border border-white/10"
              }`}
            >
              Vehículos ({vehiculos.length})
            </button>
            <button
              type="button"
              onClick={() => setTab("carrusel")}
              className={`px-4 py-2 rounded-full text-xs font-semibold transition-colors ${
                tab === "carrusel"
                  ? "bg-white text-black"
                  : "bg-white/5 text-slate-300 hover:bg-white/10 border border-white/10"
              }`}
            >
              Carrusel Portada ({slides.length})
            </button>
          </div>
        </div>

        {/* Toast */}
        {toast && (
          <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 px-4 py-2.5 rounded-full bg-emerald-500 text-black text-xs font-bold shadow-lg">
            <HiOutlineCheck className="size-4" />
            {toast}
          </div>
        )}

        {/* TAB 1: VEHÍCULOS USADOS */}
        {tab === "autos" && (
          <div className="space-y-5">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleStartNew}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white hover:bg-slate-200 text-black text-xs sm:text-sm font-bold transition-colors cursor-pointer"
              >
                <HiOutlinePlus className="size-4" />
                Agregar Auto Usado
              </button>
            </div>

            {vehiculos.length === 0 ? (
              <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-12 text-center text-slate-400 text-sm">
                No hay autos cargados. Tocá &quot;Agregar Auto Usado&quot; para sumar el primero.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {vehiculos.map((car) => (
                  <div
                    key={car.id}
                    className="rounded-2xl border border-white/10 bg-[#0d0d0d] overflow-hidden flex flex-col"
                  >
                    <div className="h-44 bg-black overflow-hidden">
                      <img
                        src={car.fotoPrincipal || GENERIC_CAR_PLACEHOLDER}
                        alt={car.nombre}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                      <div>
                        <h2 className="text-base font-bold text-white">{car.nombre}</h2>
                        <p className="text-xs text-slate-400 mt-1 line-clamp-2">
                          {car.descripcion || "Sin descripción"}
                        </p>
                        <p className="text-[11px] text-slate-500 mt-2">
                          {car.media.length} multimedia · {car.fichaTecnica.length} datos técnicos
                        </p>
                      </div>

                      <div className="flex items-center gap-2 pt-2 border-t border-white/10">
                        <button
                          type="button"
                          onClick={() => handleEditCar(car)}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-white transition-colors cursor-pointer"
                        >
                          <HiOutlinePencilSquare className="size-4" />
                          Editar
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCar(car.id, car.nombre)}
                          className="inline-flex items-center justify-center p-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 transition-colors cursor-pointer"
                          aria-label={`Eliminar ${car.nombre}`}
                        >
                          <HiOutlineTrash className="size-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: CARRUSEL PORTADA */}
        {tab === "carrusel" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-xs text-slate-400">
                Estas son las imágenes grandes que aparecen arriba de todo en la sección Usados.
              </p>
              <button
                type="button"
                onClick={handleAddSlide}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white hover:bg-slate-200 text-black text-xs font-bold transition-colors cursor-pointer"
              >
                <HiOutlinePlus className="size-4" />
                Agregar Slide
              </button>
            </div>

            <div className="space-y-4">
              {slides.map((slide, idx) => (
                <div
                  key={slide.id}
                  className="rounded-2xl border border-white/10 bg-[#0d0d0d] p-4 grid grid-cols-1 md:grid-cols-3 gap-4 items-center"
                >
                  <div className="h-36 rounded-xl overflow-hidden bg-black border border-white/10">
                    <img
                      src={slide.image || GENERIC_CAR_PLACEHOLDER}
                      alt={slide.titulo}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="md:col-span-2 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                        Slide #{idx + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDeleteSlide(slide.id)}
                        className="text-xs text-red-400 hover:text-red-300 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <HiOutlineTrash className="size-3.5" />
                        Eliminar
                      </button>
                    </div>
                    <input
                      type="text"
                      value={slide.titulo}
                      onChange={(e) => handleUpdateSlide(slide.id, { titulo: e.target.value })}
                      placeholder="Título"
                      className="w-full px-3 py-2 rounded-xl bg-black border border-white/15 text-sm text-white focus:outline-none focus:border-white/40"
                    />
                    <input
                      type="text"
                      value={slide.subtitulo}
                      onChange={(e) => handleUpdateSlide(slide.id, { subtitulo: e.target.value })}
                      placeholder="Subtítulo"
                      className="w-full px-3 py-2 rounded-xl bg-black border border-white/15 text-xs text-slate-200 focus:outline-none focus:border-white/40"
                    />
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-medium cursor-pointer">
                        <HiOutlinePhoto className="size-4" />
                        Subir foto
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={async (e) => {
                            const f = e.target.files?.[0];
                            if (!f) return;
                            const url = await compressImageFile(f, 1600, 0.85);
                            handleUpdateSlide(slide.id, { image: url });
                          }}
                        />
                      </label>
                      <input
                        type="text"
                        value={slide.image.startsWith("data:") ? "" : slide.image}
                        onChange={(e) => handleUpdateSlide(slide.id, { image: e.target.value })}
                        placeholder="O pegá una URL de imagen"
                        className="flex-1 min-w-[180px] px-3 py-1.5 rounded-lg bg-black border border-white/15 text-xs text-slate-300 focus:outline-none focus:border-white/40"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* MODAL AGREGAR / EDITAR VEHÍCULO */}
      {editingCar && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setEditingCar(null)}
        >
          <div
            className="w-full max-w-2xl bg-[#0d0d0d] border border-white/15 rounded-3xl overflow-hidden max-h-[92vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
              <h2 className="text-lg font-bold text-white">
                {isNewCar ? "Agregar Auto Usado" : `Editar: ${editingCar.nombre}`}
              </h2>
              <button
                type="button"
                onClick={() => setEditingCar(null)}
                className="size-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white"
              >
                <HiOutlineXMark className="size-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-6">
              {/* Nombre */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Nombre del vehículo
                </label>
                <input
                  type="text"
                  value={editingCar.nombre}
                  onChange={(e) =>
                    setEditingCar({ ...editingCar, nombre: e.target.value })
                  }
                  placeholder="Ej: Volkswagen Golf 1.4 TSI Highline"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black border border-white/15 text-sm text-white focus:outline-none focus:border-white/40"
                />
              </div>

              {/* Descripción */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Descripción
                </label>
                <textarea
                  rows={3}
                  value={editingCar.descripcion}
                  onChange={(e) =>
                    setEditingCar({ ...editingCar, descripcion: e.target.value })
                  }
                  placeholder="Estado general, detalles, financiación, permuta..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black border border-white/15 text-sm text-white focus:outline-none focus:border-white/40"
                />
              </div>

              {/* Foto Principal (la de la cuadrícula) */}
              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Foto principal (la que se ve en la cuadrícula)
                </label>
                <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
                  <div className="w-36 h-24 rounded-xl overflow-hidden bg-black border border-white/15 shrink-0">
                    <img
                      src={editingCar.fotoPrincipal || GENERIC_CAR_PLACEHOLDER}
                      alt="Vista previa"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 w-full space-y-2">
                    <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-white cursor-pointer">
                      <HiOutlinePhoto className="size-4" />
                      Subir foto desde dispositivo
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handleMainPhotoUpload}
                      />
                    </label>
                    <input
                      type="text"
                      value={
                        editingCar.fotoPrincipal.startsWith("data:")
                          ? ""
                          : editingCar.fotoPrincipal
                      }
                      onChange={(e) =>
                        setEditingCar({ ...editingCar, fotoPrincipal: e.target.value })
                      }
                      placeholder="O pegá la URL de la foto principal"
                      className="w-full px-3 py-2 rounded-xl bg-black border border-white/15 text-xs text-slate-200 focus:outline-none focus:border-white/40"
                    />
                  </div>
                </div>
              </div>

              {/* Más fotos o videos */}
              <div className="space-y-3">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Más fotos o videos del vehículo
                </label>

                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-white cursor-pointer">
                    <HiOutlinePhoto className="size-4" />
                    Subir fotos / videos
                    <input
                      type="file"
                      accept="image/*,video/*"
                      multiple
                      className="hidden"
                      onChange={handleGalleryUpload}
                    />
                  </label>
                </div>

                <div className="flex flex-wrap gap-2">
                  <select
                    value={newMediaType}
                    onChange={(e) =>
                      setNewMediaType(e.target.value as "image" | "video")
                    }
                    className="px-3 py-2 rounded-xl bg-black border border-white/15 text-xs text-white"
                  >
                    <option value="image">Foto (URL)</option>
                    <option value="video">Video (URL)</option>
                  </select>
                  <input
                    type="text"
                    value={newMediaUrl}
                    onChange={(e) => setNewMediaUrl(e.target.value)}
                    placeholder="Pegá URL de foto o video (.mp4)"
                    className="flex-1 min-w-[180px] px-3 py-2 rounded-xl bg-black border border-white/15 text-xs text-white focus:outline-none focus:border-white/40"
                  />
                  <button
                    type="button"
                    onClick={handleAddMediaUrl}
                    className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-white cursor-pointer"
                  >
                    Agregar
                  </button>
                </div>

                {editingCar.media.length > 0 && (
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5 pt-1">
                    {editingCar.media.map((item, idx) => (
                      <div
                        key={idx}
                        className="relative h-20 rounded-xl overflow-hidden bg-black border border-white/15 group"
                      >
                        {item.type === "video" ? (
                          <div className="w-full h-full flex flex-col items-center justify-center text-slate-300 text-[10px] gap-1">
                            <HiOutlineFilm className="size-5" />
                            Video
                          </div>
                        ) : (
                          <img
                            src={item.url}
                            alt={`Media ${idx + 1}`}
                            className="w-full h-full object-cover"
                          />
                        )}
                        <button
                          type="button"
                          onClick={() => handleRemoveMedia(idx)}
                          className="absolute top-1 right-1 size-6 rounded-full bg-black/80 text-red-400 flex items-center justify-center hover:bg-black"
                          aria-label="Quitar"
                        >
                          <HiOutlineTrash className="size-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Ficha Técnica */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Ficha Técnica
                  </label>
                  <button
                    type="button"
                    onClick={handleAddFichaRow}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-white hover:text-slate-300 cursor-pointer"
                  >
                    <HiOutlinePlus className="size-3.5" />
                    Agregar campo
                  </button>
                </div>

                <div className="space-y-2">
                  {editingCar.fichaTecnica.map((item, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={item.label}
                        onChange={(e) =>
                          handleFichaChange(idx, "label", e.target.value)
                        }
                        placeholder="Ej: Año"
                        className="w-1/3 px-3 py-2 rounded-xl bg-black border border-white/15 text-xs text-white focus:outline-none focus:border-white/40"
                      />
                      <input
                        type="text"
                        value={item.value}
                        onChange={(e) =>
                          handleFichaChange(idx, "value", e.target.value)
                        }
                        placeholder="Ej: 2022"
                        className="flex-1 px-3 py-2 rounded-xl bg-black border border-white/15 text-xs text-white focus:outline-none focus:border-white/40"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveFichaRow(idx)}
                        className="p-2 rounded-xl text-red-400 hover:bg-red-500/10 cursor-pointer"
                        aria-label="Quitar fila"
                      >
                        <HiOutlineTrash className="size-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-white/10 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setEditingCar(null)}
                className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-semibold text-slate-300 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleSaveCar}
                className="px-5 py-2 rounded-xl bg-white hover:bg-slate-200 text-xs font-bold text-black cursor-pointer"
              >
                Guardar vehículo
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
