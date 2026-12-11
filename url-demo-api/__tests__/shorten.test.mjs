import request from "supertest";
import express from "express";
import { createClient } from "redis";
import shortenRouter from "../routes/shorten.js";

let app, client;

beforeAll(async () => {
  const { RedisStore, URLShortener } = await import(
    "@the-node-forge/url-shortener"
  );

  client = createClient({
    socket: {
      host: process.env.REDIS_HOST,
      port: Number(process.env.REDIS_PORT),
    },
    password: process.env.REDIS_PASSWORD,
    username: process.env.REDIS_USERNAME,
  });

  await client.connect();

  const shortener = new URLShortener("https://sho.rt", new RedisStore(client));

  app = express();
  app.use(express.json());
  app.use("/shorten", shortenRouter(shortener));
});

afterAll(async () => {
  await client.quit();
});

describe("POST /shorten", () => {
  it("shortens a valid URL", async () => {
    const res = await request(app).post("/shorten").send({
      url: "https://example.com/test",
      alias: "test-shorten",
      expiresIn: "24h",
    });

    expect(res.statusCode).toBe(200);
    expect(res.body.shortUrl).toBe("https://sho.rt/test-shorten");
  });

  it("returns 400 if url is missing", async () => {
    const res = await request(app).post("/shorten").send({});
    expect(res.statusCode).toBe(400);
  });

  it("returns 400 for a non-http(s) url", async () => {
    const res = await request(app)
      .post("/shorten")
      .send({ url: "javascript:alert(1)" });
    expect(res.statusCode).toBe(400);
  });

  it("returns 400 for an invalid alias", async () => {
    const res = await request(app)
      .post("/shorten")
      .send({ url: "https://example.com", alias: "bad alias!" });
    expect(res.statusCode).toBe(400);
  });

  it("returns 409 when the alias is already taken", async () => {
    await request(app)
      .post("/shorten")
      .send({ url: "https://example.com/a", alias: "test-dup", override: true });
    const res = await request(app)
      .post("/shorten")
      .send({ url: "https://example.com/b", alias: "test-dup" });
    expect(res.statusCode).toBe(409);
  });
});
