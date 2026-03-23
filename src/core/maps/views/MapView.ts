import {useMapStore} from "@/core/maps/stores/MapStore";

export default function MapView () {
    const supermarkets = useMapStore((state) => state.supermarkets);

}