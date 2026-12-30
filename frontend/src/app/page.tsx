import { Suspense } from "react";
import { connection } from "next/server";
import CatalogContainer from "@/components/CatalogContainer";
import Footer from "@/components/Footer";
import HomeHero from "@/components/HomeHero";
import Navbar from "@/components/Navbar";
import { fetchApi } from "@/utils/api";

const HOW_TO_BUY = [
  { title: "Isi alamat", text: "Pilih produk, isi alamat, lalu pilih kurir. Ongkir langsung terlihat." },
  { title: "Transfer ke BCA", text: "Kamu dapat kode pesanan dan nomor rekening toko." },
  { title: "Kirim bukti lewat WhatsApp", text: "Setelah dicek, barang dikirim. Resinya bisa dilihat di Cek pesanan." },
];

async function getProducts() {
  try {
    const res = await fetchApi("/api/products", { cache: "no-store" });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? data : data.data || [];
  } catch (error) {
    console.error("Gagal mengambil data produk di server:", error);
    return [];
  }
}

async function CatalogWrapper() {
  await connection();
  const products = await getProducts();
  return <CatalogContainer initialProducts={products} />;
}

export default function HomePage() {
  return (
    <>
      <Navbar live />
      <main>
        <HomeHero />

        <Suspense fallback={<p className="wrap min-h-[60vh] py-16 text-ink-soft">Memuat produk...</p>}>
          <CatalogWrapper />
        </Suspense>

        <section className="wrap pb-12 lg:pb-16">
          <h2 className="text-2xl font-extrabold tracking-tight lg:text-3xl">Cara belinya</h2>
          <ol className="mt-6 grid gap-5 lg:grid-cols-3 lg:gap-8">
            {HOW_TO_BUY.map(({ title, text }, index) => (
              <li key={title} className="border-t-[3px] border-ink pt-3.5">
                <h3 className="text-lg font-bold">
                  {index + 1}. {title}
                </h3>
                <p className="text-ink-soft">{text}</p>
              </li>
            ))}
          </ol>
        </section>
      </main>
      <Footer />
    </>
  );
}
