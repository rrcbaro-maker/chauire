const https = require('https');
const http = require('http');
const { PlaywrightCrawler } = require('crawlee');

async function fetchWebsite(parameters) {
  const urlStr = parameters.url;
  if (!urlStr || typeof urlStr !== 'string') {
    throw new Error('URLパラメータは必須で、文字列である必要があります');
  }

  const maxContentLength = parameters.maxContentLength || 5000;

  try {
    console.log(`[fetchWebsite] Fetching via Jina: ${urlStr}`);
    
    return new Promise((resolve, reject) => {
      const jinaUrl = `https://r.jina.ai/${urlStr}`;
      
      https.get(jinaUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; ChatBot/1.0)',
          'Accept': 'text/plain'
        },
        timeout: 15000
      }, (res) => {
        let data = '';
        
        res.on('data', chunk => {
          data += chunk.toString();
        });
        
        res.on('end', () => {
          if (res.statusCode === 200) {
            if (data.length > maxContentLength) {
              data = data.substring(0, maxContentLength);
            }
            console.log('[fetchWebsite] Content retrieved via Jina, length:', data.length);
            resolve(data);
          } else {
            reject(new Error(`Jina APIエラー: ステータス ${res.statusCode}`));
          }
        });
      }).on('error', (err) => {
        reject(err);
      });
    });
  } catch (error) {
    console.error('[fetchWebsite] Catch error:', error);
    throw new Error(
      `Jina APIでのコンテンツ取得に失敗しました。URLを確認してお試しください。詳細: ${error.message}`
    );
  }
}

async function fetchWebsiteDynamic(parameters) {
  const urlStr = parameters.url;
  if (!urlStr || typeof urlStr !== 'string') {
    throw new Error('URLパラメータは必須で、文字列である必要があります');
  }

  const maxDepth = parameters.maxDepth !== undefined ? parameters.maxDepth : 0;
  const domainOnly = parameters.domainOnly !== false;
  const timeout = parameters.timeout || 10;
  const maxContentLength = parameters.maxContentLength || 2000;

  try {
    const parsedUrl = new URL(urlStr);
    const targetDomain = parsedUrl.hostname;
    let collectedContent = '';
    let pageProcessed = false;

    const crawler = new PlaywrightCrawler({
      maxRequestsPerCrawl: Math.max(1, Math.min(maxDepth * 2 + 1, 10)),
      navigationTimeoutSecs: timeout,
      minConcurrency: 1,
      maxConcurrency: 1,
      launchContext: {
        launchOptions: {
          headless: true,
          args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu']
        }
      },
      async requestHandler({ request, page }) {
        const pageUrl = request.url;
        console.log(`[fetchWebsiteDynamic] Processing: ${pageUrl}`);

        try {
          await page.waitForLoadState('domcontentloaded', { timeout: timeout * 1000 });
        } catch (e) {
          console.warn(`[fetchWebsiteDynamic] Wait for load state timeout for ${pageUrl}`);
        }

        try {
          const h1Text = await page.$eval('h1', el => el.textContent).catch(() => '');
          let bodyText = await page.$eval('body', el => el.textContent).catch(() => '');

          if (bodyText.length > maxContentLength) {
            bodyText = bodyText.substring(0, maxContentLength);
          }

          let output = `Visiting: ${pageUrl}\n`;
          if (h1Text) {
            output += `  h1: ${h1Text.trim()}\n`;
          }
          output += '  ----- page content start -----\n';
          output += bodyText.trim() + '\n';
          output += '  ----- page content end -----\n';

          collectedContent += output + '\n';
          pageProcessed = true;

          if (request.userData?.depth < maxDepth) {
            const links = await page.$$eval('a[href]', elements =>
              elements.map(el => el.getAttribute('href')).filter(Boolean)
            ).catch(() => []);

            for (const link of links) {
              if (!link) continue;
              try {
                const absoluteUrl = new URL(link, pageUrl).href;
                const linkDomain = new URL(absoluteUrl).hostname;

                if (!domainOnly || linkDomain === targetDomain) {
                  await crawler.addRequests(
                    [
                      {
                        url: absoluteUrl,
                        userData: { depth: (request.userData?.depth || 0) + 1 },
                      },
                    ],
                    { forefront: false }
                  );
                }
              } catch (e) {
                console.warn(`[fetchWebsiteDynamic] Invalid URL: ${link}`);
              }
            }
          }
        } catch (pageError) {
          console.error(`[fetchWebsiteDynamic] Page processing error:`, pageError.message);
          const bodyText = await page.evaluate(() => document.body.innerText).catch(() => 'ページ内容取得失敗');
          collectedContent += `Visiting: ${pageUrl}\n  Content: ${bodyText}\n`;
          pageProcessed = true;
        }
      },
      errorHandler: async ({ request, error }) => {
        console.error(`[fetchWebsiteDynamic] Error handler for ${request.url}:`, error.message);
      },
      failedRequestHandler: async ({ request, error }) => {
        console.error(`[fetchWebsiteDynamic] Failed request for ${request.url}:`, error.message);
      }
    });

    console.log(`[fetchWebsiteDynamic] Starting crawl for: ${urlStr}`);
    await crawler.addRequests([{ url: urlStr, userData: { depth: 0 } }]);
    await crawler.run();

    if (!pageProcessed || !collectedContent) {
      const result = 'サイトからコンテンツを取得できませんでした。';
      console.log('[fetchWebsiteDynamic] Result:', result);
      return result;
    }

    console.log('[fetchWebsiteDynamic] Content retrieved, length:', collectedContent.length);
    return collectedContent;
  } catch (error) {
    console.error('[fetchWebsiteDynamic] Catch error:', error);
    throw new Error(
      `サイトからコンテンツを取得できませんでした。URLを確認してお試しください。詳細: ${error.message}`
    );
  }
}

async function webSearch(parameters) {
  const query = parameters.query;
  if (!query || typeof query !== 'string') {
    throw new Error('query parameter is required');
  }

  const limit = Math.min(parameters.limit || 5, 10);

  return new Promise((resolve, reject) => {
    const searchUrl = `http://125.51.76.135:8080/search?q=${encodeURIComponent(query)}&format=json`;
    
    const options = {
      hostname: 'localhost',
      port: 8080,
      path: `/search?q=${encodeURIComponent(query)}&format=json`,
      method: 'GET',
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; ChatBot/1.0)',
        'Accept': 'application/json',
      },
      timeout: 10000,
    };

    const req = http.request(options, (res) => {
      let data = '';
      
      res.on('data', (chunk) => {
        data += chunk;
      });
      
      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          const results = parsed.results || [];

          if (results.length === 0) {
            resolve(`検索「${query}」の結果が見つかりませんでした。`);
            return;
          }

          let output = `Web検索「${query}」の結果:\n\n`;
          let count = 0;

          for (const result of results) {
            if (count >= limit) break;
            
            const title = result.title || 'タイトルなし';
            const url = result.url || '';
            const content = result.content || '';
            
            if (url) {
              count++;
              output += `${count}. ${title}\n`;
              output += `   ${url}\n`;
              if (content) {
                output += `   > ${content.substring(0, 150)}...\n`;
              }
              output += '\n';
            }
          }

          if (count === 0) {
            const result = `検索「${query}」の詳細結果が見つかりませんでした。`;
            console.log('[webSearch]', query, '- No results');
            resolve(result);
          } else {
            console.log('[webSearch]', query, '- Found', count, 'results');
            resolve(output);
          }
        } catch (err) {
          reject(new Error(`検索結果の解析に失敗しました: ${err.message}`));
        }
      });
    });

    req.on('error', (err) => {
      if (err.code === 'ECONNREFUSED') {
        reject(new Error(`SearXNG インスタンス (localhost:8080) に接続できません。起動されているか確認してください。`));
      } else {
        reject(new Error(`Web検索に失敗しました: ${err.message}`));
      }
    });

    req.setTimeout(10000, () => {
      req.destroy();
      reject(new Error('Web検索がタイムアウトしました'));
    });

    req.end();
  });
}

async function dateTime(parameters) {
  const action = parameters.action || 'now';
  const format = parameters.format || 'YYYY-MM-DD HH:mm:ss';

  let resultDate = new Date();

  const normalizedAction = action.toLowerCase().replace(/_/g, '');

  switch (normalizedAction) {
    case 'now':
    case 'getcurrentdatetime':
      resultDate = new Date();
      break;
    case 'adddays':
      const days = parameters.days || 0;
      resultDate = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
      break;
    case 'startofday':
      resultDate = new Date(resultDate.getFullYear(), resultDate.getMonth(), resultDate.getDate(), 0, 0, 0, 0);
      break;
    case 'endofday':
      resultDate = new Date(resultDate.getFullYear(), resultDate.getMonth(), resultDate.getDate(), 23, 59, 59, 999);
      break;
    default:
      throw new Error(`unsupported action: ${action}`);
  }

  const result = formatDate(resultDate, format);
  console.log('[dateTime]', action, '-', result);
  return result;
}

function formatDate(date, format) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const seconds = String(date.getSeconds()).padStart(2, '0');

  return format
    .replace('YYYY', year)
    .replace('MM', month)
    .replace('DD', day)
    .replace('HH', hours)
    .replace('mm', minutes)
    .replace('ss', seconds);
}

async function executeCode(parameters) {
  const code = parameters.code;
  if (!code || typeof code !== 'string') {
    throw new Error('code parameter is required');
  }

  const timeout = parameters.timeout || 5000;

  return new Promise((resolve, reject) => {
    const timeoutId = setTimeout(() => {
      reject(new Error('Code execution timeout'));
    }, timeout);

    try {
      const result = eval(code);
      clearTimeout(timeoutId);
      const resultStr = `Code execution result: ${JSON.stringify(result)}`;
      console.log('[executeCode]', resultStr);
      resolve(resultStr);
    } catch (err) {
      clearTimeout(timeoutId);
      console.error('[executeCode] Error:', err);
      reject(new Error(`Code execution failed: ${err.message}`));
    }
  });
}

async function executeTool(toolName, parameters) {
  switch (toolName) {
    case 'fetch_website':
      return await fetchWebsite(parameters);
    case 'fetch_website_dynamic':
      return await fetchWebsiteDynamic(parameters);
    case 'web_search':
      return await webSearch(parameters);
    case 'datetime':
      return await dateTime(parameters);
    case 'execute_code':
      return await executeCode(parameters);
    default:
      throw new Error(`Unknown tool: ${toolName}`);
  }
}

module.exports = {
  fetchWebsite,
  fetchWebsiteDynamic,
  webSearch,
  dateTime,
  executeCode,
  executeTool,
};
