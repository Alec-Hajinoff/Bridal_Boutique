import React, { useEffect, useRef, useState } from "react";
import { fashnApi, mainComponent } from "./ApiService";
import "./MainComponent.css";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "";
const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
const ACCEPTED_IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"];

function getImageUrl(imagePath) {
  // Builds an image path to be used in JSX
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
  const [tryOnState, setTryOnState] = useState({});
  const fileInputRefs = useRef({}); // Reference DOM nodes and is used to trigger the file input click event.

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

  const updateProductTryOn = (productId, patch) => {
    setTryOnState((prev) => ({
      ...prev,
      [productId]: {
        file: null,
        previewUrl: "",
        isGenerating: false,
        error: "",
        resultImagePath: "",
        ...prev[productId],
        ...patch,
      },
    }));
  };

  const handleUploadClick = (productId) => {
    // When a user clicks 'Upload your full body image' button, it triggers the file input click event.
    fileInputRefs.current[productId]?.click();
  };

  const handleFileChange = (productId, event) => {
    const file = event.target.files?.[0] ?? null;
    if (!file) {
      return;
    }

    if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
      updateProductTryOn(productId, {
        file: null,
        error: "Choose a PNG, JPG, or WebP image.",
      });
      event.target.value = "";
      return;
    }

    if (file.size > MAX_IMAGE_BYTES) {
      updateProductTryOn(productId, {
        file: null,
        error: "The image must be smaller than 2 MB.",
      });
      event.target.value = "";
      return;
    }

    const prevUrl = tryOnState[productId]?.previewUrl; // Invalidates old URL when a new file is selected to prevent memory leaks.
    if (prevUrl) {
      URL.revokeObjectURL(prevUrl);
    }

    updateProductTryOn(productId, {
      file,
      previewUrl: URL.createObjectURL(file),
      error: "",
    });
    event.target.value = "";
  };

  const handleGeneratePreview = async (productId) => {
    const current = tryOnState[productId];
    if (!current?.file) { // If the user hasn't uploaded a full body image, we show an error message and return early.
      updateProductTryOn(productId, {
        error: "Please upload your full body image first.",
      });
      return;
    }

    updateProductTryOn(productId, {
      isGenerating: true,
      error: "",
      resultImagePath: "",
    });

    try {
      const data = await fashnApi(productId, current.file);
      updateProductTryOn(productId, {
        isGenerating: false,
        resultImagePath: data.output_image_path || "",
      });
    } catch (err) {
      updateProductTryOn(productId, {
        isGenerating: false,
        error: err.message || "Could not generate try-on preview.",
      });
    }
  };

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
              const imageUrl = getImageUrl(product.image_path); // Image path being used that we built at the top of the file.
              const numericPrice = Number(product.price);
              const formattedPrice = Number.isFinite(numericPrice)
                ? numericPrice.toFixed(2)
                : product.price;
              const itemTryOn = tryOnState[product.id] || {};
              const resultUrl = getImageUrl(itemTryOn.resultImagePath); // Image path for the try-on result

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
                      <div>
                        <h2 className="card-title h5">{product.name}</h2>
                        <p className="card-text fw-semibold mb-3">
                          £{formattedPrice}
                        </p>
                      </div>

                      <div>
                        <input
                          ref={(el) => {
                            fileInputRefs.current[product.id] = el;
                          }}
                          type="file"
                          accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
                          onChange={(e) => handleFileChange(product.id, e)}
                          className="d-none"
                        />

                        <div className="d-flex flex-wrap gap-2">
                          <button
                            type="button"
                            className="btn btn-outline-secondary btn-sm"
                            onClick={() => handleUploadClick(product.id)}
                            disabled={itemTryOn.isGenerating}
                          >
                            Upload your full body image
                          </button>

                          <button
                            type="button"
                            className="btn btn-dark btn-sm"
                            onClick={() => handleGeneratePreview(product.id)}
                            disabled={itemTryOn.isGenerating}
                          >
                            Generate a try on preview
                          </button>
                        </div>

                        {itemTryOn.file && (
                          <p className="small text-muted mt-2 mb-0">
                            Selected: {itemTryOn.file.name}
                          </p>
                        )}

                        {itemTryOn.isGenerating && (
                          <p className="small mt-2 mb-0" role="status">
                            Generating a preview, please wait...
                          </p>
                        )}

                        {itemTryOn.error && (
                          <p
                            className="small text-danger mt-2 mb-0"
                            role="alert"
                          >
                            {itemTryOn.error}
                          </p>
                        )}

                        {resultUrl && (
                          <div className="mt-3">
                            <img
                              src={resultUrl}
                              alt={`Try-on preview for ${product.name}`}
                              className="img-fluid rounded"
                            />
                          </div>
                        )}
                      </div>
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
