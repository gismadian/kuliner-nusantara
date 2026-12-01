'use client'

import Footer from "@/components/Footer"
import { useParams, useRouter } from "next/navigation"
import { useState, useEffect, Suspense } from "react"
import { getMenuById, getRecomendationMenu } from "@/app/components/route"
import { FaArrowRight, FaStar, FaUtensils, FaMapLocation, FaMapPin } from "react-icons/fa6"
import Link from "next/link"

function DetailMakananContent() {
    const params = useParams();
    const router = useRouter();
    const [makanan, setMakanan] = useState(null)
    const [recomMenu, setRecomMenu] = useState([])
    const [activeTab, setActiveTab] = useState("deskripsi")

    useEffect(() => {
        if (params?.id) {
            const data = getMenuById(params.id);
            setMakanan(data)
        }
        const rekomendasi = getRecomendationMenu(6)
            .filter((item) => item.id !== params?.id)
            .slice(0, 5)
        setRecomMenu(rekomendasi)
    },[params]);

    if (!makanan) {
        return (
            <div>
                <h2>
                    Memuat Kuliner ...
                </h2>
                <p>
                    Data makanan tidak ditemukan
                </p>
                <Link
                href="/jelajahi">
                    Kembali
                </Link>
            </div>
        )
    }

    return (
        <div className="flex w-full flex-1 font-[Montserrat] justify-center sm:bg-[#f5ebdd] items-center  overflow-hidden">
            <div className="flex flex-col w-full min-h-screen  backdrop-blur-md ">
                <span className="flex w-full h-15  justify-between items-center px-2 rounded-t-2xl border-b-2 shrink-0">
                    <p className="text-gray-400">
                        {makanan.category}
                    </p>
                        <button
                        onClick={() => router.back()}
                        className="flex h-auto items-center gap-2 cursor-pointer">
                            Kembali <FaArrowRight/>                  
                        </button>
                </span>
                <div className="flex sm:flex-row flex-col gap-5">
                    <div className="w-full sm:w-1/2">
                        <img
                            src={makanan.image}
                            alt={makanan.name}
                            className="w-full h-auto sm:h-135 object-cover"
                        />
                    </div>
                    <div className="flex flex-col sm:h-135 sm:w-1/2 w-full sm:px-0 px-2 py-2 overflow-y-auto pr-3 scrollbar-custom">
                        <div className="sm:text-lg text-sm pt-2">
                            Jelajahi / {makanan.pulau} /  <span className="text-[#c59b27]"> {makanan.name} </span>
                        </div>
                        <h1 className="sm:text-5xl lg:text-6xl text-3x font-[Playfair_Display] font-semibold leading-tight">
                            {makanan.name}
                        </h1>
                        <span className="sm:pt-5 pt-2 sm:text-2xl text-lg text-[#c59b27] font-semibold">
                            Harga: {makanan.price_range_ind}
                        </span>
                        <p className="sm:text-md text-sm pt-2 pb-1">
                            {makanan.is_halal? "Halal" : "Non Halal"}
                        </p>
                        <p className="text-[11px] sm:text-xs text-stone-500 pt-1 tracking-wide leading-relaxed">
                            <span className="font-semibold text-stone-700">Terkait:</span>{" "}
                            <span className="text-stone-500/90 italic">
                                {makanan.search_keywords_ind?.join(", ")}
                            </span>
                        </p>
                        <ul className="flex w-full justify-around sm:pt-6 pt-3">
                            <li>
                                <button
                                type="button"
                                onClick={() => setActiveTab("deskripsi")}    
                                className={`pb-2 text-sm sm:text-base cursor-pointer font-medium transition-all  ${
                                    activeTab === "deskripsi"
                                    ? "border-b-2 border-[#c59b27] text-[#c59b27] font-bold"
                                    : "border-b-2 text-gray-500 hover:text-black"
                                }`}
                                >
                                    Deskripsi
                                </button>
                            </li>
                            <li>
                                <button
                                type="button"
                                onClick={() => setActiveTab("bahan")}    
                                className={`pb-2 text-sm sm:text-base cursor-pointer font-medium transition-all  ${
                                    activeTab === "bahan"
                                    ? "border-b-2 border-[#c59b27] text-[#c59b27] font-bold"
                                    : "border-b-2 text-gray-500 hover:text-black"
                                }`}
                                >
                                    Bahan utama
                                </button>
                            </li>
                            <li>
                                <button
                                type="button"
                                onClick={() => setActiveTab("rasa")}
                                className={`pb-2 text-sm sm:text-base cursor-pointer font-medium transition-all  ${
                                    activeTab === "rasa"
                                    ? "border-b-2 border-[#c59b27] text-[#c59b27] font-bold"
                                    : "border-b-2 text-gray-500 hover:text-black"
                                }`}
                                >
                                    Cita Rasa
                                </button>
                            </li>
                        </ul>
                        {/* subbab */}
                        <div className="h-61.25 pr-4">
                            {activeTab === "deskripsi" && (
                                <p
                                className="text-justify sm:pt-3 pt-1 sm:text-lg text-sm">
                                    {makanan.description_ind}
                                </p>
                            )}

                            {activeTab === "bahan" && (
                                <ul className="text-justify sm:pt-3 pt-1 sm:text-lg text-sm list-decimal px-5">
                                    {makanan.ingredients_ind?.map((bahan, idx) => (
                                        <li key={idx}>
                                            {bahan}
                                        </li>
                                    ))}
                                </ul>
                            )}
                            
                            {activeTab === "rasa" && (
                                <ul className="text-justify sm:pt-3 pt-1 sm:text-lg text-sm list-decimal px-5">
                                    {makanan.flavor_profile?.map((rasa, idx) => (
                                        <li key={idx}>
                                             {rasa}
                                        </li>
                                    ))}
                                </ul>
                            )}
                           
                            
                        </div>
                    </div>
                </div>

                <div className="w-full min-h-full mt-10 px-3 pb-3">
                    <h1 className="text-4xl font-[Playfair_Display] font-semibold pl-3">
                        Restoran yang Menyediakan
                    </h1>

                    {makanan.restoran?.length > 0 ? (
                        <div className="flex flex-col gap-4 mt-4 px-3 w-full">
                            {makanan.restoran.map((resto, index) => (
                                <div
                                    key={index}
                                    className="flex flex-col sm:flex-row overflow-hidden w-full min-h-70 bg-white/50 rounded-xl"
                                >
                                    {/* BAGIAN KIRI: Preview Lokasi Restoran */}
                                    <div className="flex flex-col sm:flex-row w-full">
                                        <div className="w-full sm:w-64 h-44 sm:h-auto shrink-0 bg-stone-200">
                                            {resto.google_maps?.[0] ? (
                                                <iframe
                                                    src={`https://www.google.com/maps?q=${encodeURIComponent(
                                                        resto.google_maps[0].nama_tempat
                                                    )}&output=embed`}
                                                    className=" w-full h-full border-0"
                                                    loading="lazy"
                                                    title={resto.nama_restoran}
                                                />
                                            ) : (
                                                <div className="w-full h-full flex items-center justify-center text-sm text-stone-500">
                                                    Foto restoran
                                                </div>
                                            )}
                                        </div>
                                        <div className="flex flex-col justify-center flex-1 p-4">
                                            <span className="text-sm bg-stone-100 border border-stone-300 text-stone-700 w-fit px-2.5 py-0.5 rounded-md mb-2">
                                                Restoran
                                            </span>

                                            <h2 className="font-bold sm:text-4xl text-xl font-[Playfair_Display]">
                                                {resto.nama_restoran}
                                            </h2>
                                            <p className="text-sm text-gray-600 pt-1">
                                                {resto.lokasi}
                                            </p>
                                            <p className="text-xs text-stone-500 mt-1">{resto.catatan}</p>
                                        </div>
                                    </div>

                                    {/* BAGIAN KANAN: Detail Restoran */}
                                        {/* Loop array google_maps */}
                                        <div
                                         className="flex flex-wrap gap-2 mt-3 items-center">
                                            {resto.google_maps?.map((map, mapIdx) => (
                                                <a
                                                    key={mapIdx}
                                                    href={map.url}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    title={map.nama_tempat}
                                                    className="w-full h-fit sm:text-base text-sm justify-center items-center flex bg-white/75 text-black px-3 py-1.5 rounded-lg font-semibold hover:bg-white/50 text-nowrap gap-2 font-[Montserrat] shadow-sm mr-4"
                                                >
                                                    <FaMapLocation className="text-black" aria-hidden="true" />
                                                    Lihat Detail
                                                </a>
                                            ))}
                                        </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <p className="text-sm text-gray-500 mt-2">
                            Belum ada data restoran untuk makanan ini.
                        </p>
                    )}
                </div>

                {/* --- Section: Rekomendasi Kuliner --- */}
                <section className="w-full px-6 py-10 flex flex-col gap-6">
                    <div className="flex w-full flex-row justify-between items-center">
                        <div>
                            <h2 className="font-[Playfair_Display] text-4xl font-bold">
                                Rekomendasi Kuliner
                            </h2>
                            <p className="font-[Montserrat] text-gray-500 text-sm">
                                Pilihan makanan khas yang sering dicari
                            </p>
                        </div>
                        {/* Link Lihat Semua (Desktop) */}
                        <div>
                            <Link href="/jelajahi" className="sm:flex hidden items-center gap-2 font-[Montserrat]">
                                Lihat semua <FaArrowRight />
                            </Link>
                        </div>
                    </div>

                    {/* Grid Card Rekomendasi Kuliner */}
                    <div className="flex w-full min-h-72 justify-center">
                        <ul className="flex flex-wrap gap-4 text-xl px-3 font-[Montserrat] justify-center">
                            {recomMenu.map((recom) => (
                                <li
                                    key={recom.id}
                                    className="sm:w-68 w-full h-70 flex-col rounded-2xl bg-linear-to-br from-white via-[#fffaf2] to-[#faeedb] border border-amber-200/70 shadow-lg shadow-amber-900/5 hover:border-amber-400 hover:shadow-xl hover:shadow-amber-500/15 hover:-translate-y-1.5 transition-all duration-300 text-stone-800"
                                >
                                    <Link href={`/jelajahi/${recom.id}`}>
                                        <img
                                            src={recom.image}
                                            alt={recom.name}
                                            className="w-full h-40 object-cover rounded-xl p-2"
                                        />
                                        <span className="flex flex-col py-2 mx-2">
                                            <p className="text-xs text-black truncate flex bg-amber-500 w-fit px-2 py-0.5 rounded-full">
                                                {recom.pulau}
                                            </p>
                                            <h3 className="text-lg font-bold font-[Playfair_Display] truncate">
                                                {recom.name}
                                            </h3>
                                            <p className="text-xs flex items-center gap-1 text-gray-500">
                                                <FaMapPin className="text-black" /> {recom.origin}, {recom.pulau}
                                            </p>
                                            <p className="text-xs flex pt-0.5 gap-1">
                                                Kisaran harga: <span>{recom.price_range_ind}</span>
                                            </p>
                                            <p className="text-xs items-center flex gap-1 pt-1">
                                                <FaStar /> {recom.rating || "Tidak ada"}
                                            </p>
                                        </span>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </div>

                    {/* Link Lihat Semua (Mobile) */}
                    <div>
                        <Link href="/jelajahi" className="sm:hidden flex items-center gap-2 font-[Montserrat]">
                            Lihat semua <FaArrowRight />
                        </Link>
                    </div>
                </section>
            </div>
            
        </div>
    )
}

export default function DetailMakanan() {
    return (
        <Suspense
        fallback={
            <div className="flex w-full min-h-screen justify-center items-center bg-[#f5ebdd] font-[Montserrat] overflow-hidden">
                    <p className="text-stone-500 font-semibold animate-pulse text-sm">
                        Memuat data kuliner...
                    </p>
                </div>
            }
            >
            <DetailMakananContent />
            <Footer/>
        </Suspense>
    );
}