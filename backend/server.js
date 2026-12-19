import express from "express";
import cors from "cors";
import "dotenv/config";
import { PrismaClient } from "./generated/prisma/index.js";
import { PrismaPg } from "@prisma/adapter-pg";

const app = express();
const adapter = new PrismaPg({connectionString: process.env.DATABASE_URL});

const prisma = new PrismaClient({ adapter });

app.use(cors({ 
  origin: [
    "http://localhost:5173",
    "http://localhost:4173"
  ] 
}));
app.use(express.json());

app.get("/api/health", (req, res) => {
  res.json({ message: "Tech Finder backend works!" });
});

app.get("/api/deals", async (req, res) => {
  const query = req.query.search || "laptop";

  try {
    const url = new URL(
      "https://api.openwebninja.com/realtime-bestbuy-data/search"
    );

    url.searchParams.set("query", query);

    const response = await fetch(url, {
      headers: {
        "x-api-key": process.env.OPENWEBNINJA_API_KEY
      }
    });

    if (!response.ok) {
      throw new Error(`API error: ${response.status}`);
    }

    const data = await response.json();
    const products = data.data?.products ?? [];
    const words = query.toLowerCase().trim().split(/\s+/);

    const matchingProducts = products.filter((product) => {
      const title = (product.title || "").toLowerCase();

      return words.every((word) => title.includes(word));
    });

    console.log("Products received:", products.length);

    const deals = matchingProducts
      .filter((product) => {
        const price = Number(product.price);
        const original = Number(product.list_price);

        return price > 0 && original > price;
      })
      .map((product) => {
        const name = product.title || "Unknown product";
        const title = name.toLowerCase();

        let category = "Accessories";

        if (title.includes("laptop") || title.includes("macbook")) {
          category = "Laptops";
        } else if (title.includes("monitor")) {
          category = "Monitors";
        } else if (title.includes("ssd") || title.includes("storage")) {
          category = "Storage";
        }

        return {
          id: String(product.product_id || product.url),
          name: name,
          regularPrice: Number(product.list_price),
          salePrice: Number(product.price),
          image: product.image,
          url: product.url,
          category: category
        };
      });

    console.log("Discounted products:", deals.length);

  res.json(deals);
  } catch (error) {
    console.error(error.message);
    res.status(502).json({
      error: "Could not retrieve products"
    });
  }
});


app.get("/api/saved-deals", async (req, res) => {
  try {
    const deals = await prisma.savedDeal.findMany({
      orderBy: {
        createdAt: "desc"
      }
    });

    res.json(deals);
  } catch (error) {
    console.error(error);
    res.status(500).json({
      error: "Could not retrieve saved deals"
    });
  }
});


app.post("/api/saved-deals", async (req, res) => {
  try {
    const {
      productId,
      name,
      category,
      image,
      url,
      regularPrice,
      salePrice
    } = req.body;

    if (
      !productId ||
      !name ||
      typeof regularPrice !== "number" ||
      typeof salePrice !== "number" ||
      !Number.isFinite(regularPrice) ||
      !Number.isFinite(salePrice) ||
      regularPrice < 0 ||
      salePrice < 0
    ) {
      return res.status(400).json({
        error: "Invalid product information"
      });
    }

    const savedDeal = await prisma.savedDeal.create({
      data: {
        productId: String(productId),
        name,
        category,
        image,
        url,
        regularPrice,
        salePrice
      }
    });

    res.status(201).json(savedDeal);
  } catch (error) {
    if (error.code === "P2002") {
      return res.status(409).json({
        error: "Product already saved"
      });
    }

    console.error(error);
    res.status(500).json({
      error: "Could not save deal"
    });
  }
});

app.patch("/api/saved-deals/:id", async (req, res) => {
  const id = Number(req.params.id);
  const { targetPrice, notes } = req.body;

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: "Invalid ID" });
  }

  const changes = {};

  if (targetPrice !== undefined) {
    if (
      targetPrice !== null &&
      (typeof targetPrice !== "number" ||
        !Number.isFinite(targetPrice) ||
        targetPrice < 0)
    ) {
      return res.status(400).json({
        error: "Invalid target price"
      });
    }

    changes.targetPrice = targetPrice;
  }

  if (notes !== undefined) {
    if (notes !== null && typeof notes !== "string") {
      return res.status(400).json({
        error: "Invalid notes"
      });
    }

    changes.notes = notes;
  }

  if (Object.keys(changes).length === 0) {
    return res.status(400).json({
      error: "Nothing to update"
    });
  }

  try {
    const deal = await prisma.savedDeal.update({
      where: { id },
      data: changes
    });

    res.json(deal);
  } catch (error) {
    if (error.code === "P2025") {
      return res.status(404).json({
        error: "Saved deal not found"
      });
    }

    console.error(error);
    res.status(500).json({
      error: "Could not update deal"
    });
  }
});

app.delete("/api/saved-deals/:id", async (req, res) => {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: "Invalid ID" });
  }

  try {
    await prisma.savedDeal.delete({
      where: { id }
    });

    res.json({ message: "Deal deleted successfully" });
  } catch (error) {
    if (error.code === "P2025") {
      return res.status(404).json({
        error: "Saved deal not found"
      });
    }

    console.error(error);
    res.status(500).json({
      error: "Could not delete deal"
    });
  }
});

app.listen(3001, () => {
  console.log("Server running on port 3001");
});
