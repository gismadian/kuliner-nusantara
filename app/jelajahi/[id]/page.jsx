import DetailMakanan from "./DetailMakanan";
import DATA_PULAU from "@/data";

export function generateStaticParams() {
    return DATA_PULAU.flatMap((pulau) =>
        pulau.menu[0].data.map((menu) => ({
            id: menu.id,
        }))
    );
}

export default function Page() {
    return <DetailMakanan />;
}
