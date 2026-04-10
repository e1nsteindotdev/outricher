import { PlaywrightCrawler, Dataset } from 'crawlee';

// 1. Initialize the ultimate crawler
const crawler = new PlaywrightCrawler({
  // Crawlee automatically handles stealth, proxies, and retries here
  launchContext: {
    launchOptions: {
      headless: false,
    },
  },

  maxRequestsPerCrawl: 10,
  minConcurrency: 1,
  maxConcurrency: 1,

  async requestHandler({ page, request, log }) {
    log.info(`Scraping profile: ${request.url}`);

    // Wait for the profile header to actually load
    await page.waitForSelector('header', { timeout: 15000 });

    // Handle the "Close" button more aggressively
    const closeButton = page.getByRole('button', { name: /close|not now/i });
    if (await closeButton.isVisible()) {
      await closeButton.click();
    }

    // Use a more stable way to find followers
    // Look for the link that contains the word "followers"
    const followersLink = page.locator('a[href*="/followers/"]');
    const rawFollowers = await followersLink.innerText();

    // Logic to handle 1.2M, 500K, etc.
    const cleanFollowers = rawFollowers.replace(/followers/i, '').trim();

    const bio = await page.locator('header section').first().innerText();

    const data = {
      url: request.url,
      followersCount: cleanFollowers, // Keep as string to preserve M/K suffixes
      bio: bio.split('\n')[0], // Just get the first line
    };

    console.log(data);
    await Dataset.pushData(data);
  },
});

// Run it!
await crawler.run(['http://www.instagram.com/einstein.tsx/']);
