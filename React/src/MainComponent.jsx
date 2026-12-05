import React, { useEffect, useState } from "react";
import { mainComponent } from "./ApiService";
import "./MainComponent.css";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "";

function getImageUrl(imagePath) {
  if (!imagePath) {
    return "";
  }
  if (/^https?:\/\//i.test(imagePath)) {
    return imagePath;
  }
  const cleanPath = String(imagePath).replace(/^\/+/, "");
  return `${API_BASE_URL}/Bridal_Boutique/${cleanPath}`;
}

function MainComponent() {
  const [products, setProducts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let isMounted = true;

    const loadProducts = async () => {
      setIsLoading(true);
      setError("");

      try {
        const items = await mainComponent();
        if (isMounted) {
          setProducts(items);
        }
      } catch (err) {
        if (isMounted) {
          setError(err.message || "Unable to load gowns.");
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    loadProducts();

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <div className="overflow-hidden">
      <div className="container main-container">
        {isLoading && <p role="status">Loading gowns…</p>}

        {!isLoading && error && (
          <p className="text-danger" role="alert">
            {error}
          </p>
        )}

        {!isLoading && !error && products.length === 0 && (
          <p>No gowns available right now.</p>
        )}

        {!isLoading && !error && products.length > 0 && (
          <div className="row g-4">
            {products.map((product) => {
              const imageUrl = getImageUrl(product.image_path);
              const numericPrice = Number(product.price);
              const formattedPrice = Number.isFinite(numericPrice)
                ? numericPrice.toFixed(2)
                : product.price;

              return (
                <div className="col-12 col-sm-6 col-lg-4" key={product.id}>
                  <article className="card h-100">
                    {imageUrl && (
                      <img
                        src={imageUrl}
                        alt={product.name}
                        className="card-img-top main-component__image"
                      />
                    )}
                    <div className="card-body d-flex flex-column justify-content-between">
                      <h2 className="card-title h5">{product.name}</h2>
                      <p className="card-text fw-semibold mb-0">
                        £{formattedPrice}
                      </p>
                    </div>
                  </article>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default MainComponent;
