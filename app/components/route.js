import DATA_PULAU from "../../data";

export function getMenuById(id) {
    for (const pulau of DATA_PULAU) {
        const item = pulau.menu[0].data.find((menu) => menu.id === id);
        if (item) {
            return {
                ...item,
                pulau : pulau.nama,
                restoran: getRestoranByMenu(item.name, pulau.nama)
            }
        }
    }
    return null;
}

const ALL_MENU =  DATA_PULAU.flatMap((pulau) =>
    pulau.menu[0].data.map((item) => ({
        ...item,
        pulau: pulau.nama,
    }))
)

export function getPopularMenu(jumlah = 4) {
    const randomMenu = [...ALL_MENU].sort(() => 0.5 - Math.random());
    return randomMenu.slice(0, jumlah)
}

const RECOM_MENU = DATA_PULAU.flatMap((recom) => 
    recom.menu[0].data.map((item) => ({
        id: item.id,
        name: item.name,
        origin: item.origin,
        image: item.image,
        category: item.category,
        price_range_ind: item.price_range_ind,
        price_source: item.price_source,
        pulau: recom.nama,
        price: item.price_range_ind,
        rating: item.rating
    }))
)

export function getRecomendationMenu(jumlah = 5) {
    const recomMenu = [...RECOM_MENU].sort(() => 0.5 - Math.random());
    return recomMenu.slice(0, jumlah)
}

const ALL_IMAGE = ALL_MENU.filter((item) => 
    Boolean(item.image)
)

export function getImagePopularMenu(jumlah = 15) {
    const randomImage = [...ALL_IMAGE].sort(() => 0.5 - Math.random());
    return randomImage.slice(0, jumlah)
}


const ALL_ISLAND = DATA_PULAU.map((pulau) => ({
    id: pulau.id,
    nama:pulau.nama,
    desc: pulau.deskripsi,
    gambar_pulau: pulau.bentuk_pulau,
    total_kuliner: pulau.menu[0].total,
    makanan: pulau.menu[0].data,
    preview_menu: pulau.menu[0].data.slice(0,2)
}));

export function getIsland(jumlah =  8){
    // const randomIsland = [...ALL_ISLAND].sort(() => 0.5 - Math.random());
    return ALL_ISLAND.slice(0,jumlah)
}

export default  getImagePopularMenu;

export function searchMenu(keyword = "") {
    if (!keyword.trim()) return []
    const lower = keyword.toLowerCase()
    return ALL_MENU.filter(
        (item) => 
            item.name.toLocaleLowerCase().includes(lower) || 
            item.origin.toLocaleLowerCase().includes(lower) ||
            item.category.toLocaleLowerCase().includes(lower) ||
            item.ingredients_ind?.join("").toLocaleLowerCase().includes(lower)
    );
} 

export function getRestoranByMenu(menuName, pulauName) {
    if (!menuName) return []
    const targetMenu = menuName.toLowerCase().trim()

    // Fokus ke pulau tempat makanan berasal agar lebih cepat & akurat
    const targetIslands = pulauName
        ? DATA_PULAU.filter((p) => p.nama === pulauName)
        : DATA_PULAU

    return targetIslands.flatMap((pulau) => {
        // Gabungkan daftar halal & non_halal sambil menandai statusnya
        const halalList = (pulau.restoran?.halal || []).map((resto) => ({
            ...resto,
            is_halal: true,
        }))
        const nonHalalList = (pulau.restoran?.non_halal || []).map((resto) => ({
            ...resto,
            is_halal: false,
        }))

        // Ambil restoran yang cakupan_makanan-nya berisi nama makanan ini,
        // lalu pecah per google_maps agar 1 tempat = 1 card
        return [...halalList, ...nonHalalList]
            .filter((resto) =>
                resto.cakupan_makanan?.some(
                    (makanan) => makanan.toLowerCase().trim().includes(targetMenu)
                )
            )
            .flatMap((resto) =>
                resto.google_maps?.length > 0
                    ? resto.google_maps.map((map) => ({
                          ...resto,
                          nama_tempat: map.nama_tempat,
                          map_url: map.url,
                      }))
                    : [{ ...resto, nama_tempat: resto.nama_restoran, map_url: null }]
            )
    })
}