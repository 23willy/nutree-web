export async function fetchSupermarkets(bbox: [number, number, number, number]) {

    const [s,w,n,e] = bbox;
    const query = `[out:json];node["shop"="supermarket"](${s},${w},${n},${e});out body;`
    const response = await fetch("https://overpass-api.de/api/interpreter", {
        method: "POST",
        body: query
    })
    return response.json();
}