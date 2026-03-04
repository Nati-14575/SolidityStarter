import { useEffect, useState } from "react";

const API_KEY = import.meta.env.VITE_GIPHY_API;

const useFetch = ({ keyword }: { keyword: string }) => {
  const [gifUrl, setGifUrl] = useState("");
  const fetchGif = async () => {
    try {
      const response = await fetch(
        `https://api.giphy.com/v1/gifs/search?api_key=${API_KEY}&q=${keyword}&limit=1`,
      );
      const data = await response.json();
      if (data.data.length > 0) {
        setGifUrl(data.data[0].images.original.url);
      }
    } catch (error) {
      setGifUrl("https://media.giphy.com/media/YaOxRsmrv9IeA/giphy.gif");
      console.error("Error fetching GIF:", error);
    }
  };
  useEffect(() => {
    if (keyword) {
      fetchGif();
    }
  }, [keyword]);

  return gifUrl;
};

export default useFetch;
