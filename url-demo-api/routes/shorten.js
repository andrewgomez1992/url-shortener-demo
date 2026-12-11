const express = require("express");

const shortenRouter = (shortener) => {
  const router = express.Router();

  /**
   * POST /shorten
   * Body: { url: string, alias?: string, expiresIn?: string, override?: boolean }
   * Response: { shortUrl: string }
   */
  router.post("/", async (req, res) => {
    const { url, alias, expiresIn, override } = req.body;

    if (!url || typeof url !== "string") {
      return res.status(400).json({ error: 'Missing or invalid "url" field.' });
    }

    try {
      const shortUrl = await shortener.shorten(url, {
        alias,
        expiresIn,
        override,
      });
      res.json({ shortUrl });
    } catch (err) {
      // Bad input from the client is a 400, a taken alias is a 409.
      const msg = err.message || "";
      if (/already in use/i.test(msg)) {
        return res.status(409).json({ error: msg });
      }
      if (/^Invalid (URL|alias|expiresIn)/i.test(msg)) {
        return res.status(400).json({ error: msg });
      }
      res.status(500).json({ error: msg });
    }
  });

  return router;
};

module.exports = shortenRouter;
