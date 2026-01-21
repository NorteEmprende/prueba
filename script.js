const SHEET_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vRkc4vazCHrgzXe9gkhMqZPKEQFor5493mm9iwZ8AqUO3wLMl4WbmJvv6leMBrmRlwX9bOF0-mzsZOF/pub?gid=0&single=true&output=csv';

document.addEventListener('DOMContentLoaded', () => {
  const newsContainer = document.getElementById('news-container');

  fetchNews();

  async function fetchNews() {
    try {
      const response = await fetch(SHEET_URL);
      if (!response.ok) throw new Error('Network response was not ok');
      const data = await response.text();
      const parsedData = parseCSV(data);

      // Sort: Newest date first
      parsedData.sort((a, b) => b.dateObj - a.dateObj);

      renderNews(parsedData);
    } catch (error) {
      console.error('Error fetching news:', error);
      newsContainer.innerHTML = '<p class="subtitle" style="color: red;">Error cargando las noticias. Por favor verifique su conexión o intente más tarde.</p>';
    }
  }

  function parseCSV(csvText) {
    const lines = csvText.split(/\r?\n/);

    // A simple CSV parser that handles quoted fields
    const parseLine = (line) => {
      const result = [];
      let start = 0;
      let inQuotes = false;
      for (let i = 0; i < line.length; i++) {
        if (line[i] === '"') {
          inQuotes = !inQuotes;
        } else if (line[i] === ',' && !inQuotes) {
          let field = line.substring(start, i);
          // Remove quotes if present
          if (field.startsWith('"') && field.endsWith('"')) {
            field = field.slice(1, -1).replace(/""/g, '"');
          }
          result.push(field.trim());
          start = i + 1;
        }
      }
      // Last field
      let field = line.substring(start);
      if (field.startsWith('"') && field.endsWith('"')) {
        field = field.slice(1, -1).replace(/""/g, '"');
      }
      result.push(field.trim());
      return result;
    };

    const items = [];

    for (let i = 0; i < lines.length; i++) {
      if (!lines[i].trim()) continue; // Skip empty lines

      const cols = parseLine(lines[i]);

      // Expected columns: Date, Description, URL
      if (cols.length < 3) continue;

      // Check if it's a header row
      const firstColLower = cols[0].toLowerCase();
      if (firstColLower.includes('fecha') || firstColLower.includes('date')) continue;

      // Parse Date: Expecting DD-MM-YYYY or DD/MM/YYYY
      const dateStr = cols[0];
      const dateParts = dateStr.split(/[-/]/);

      if (dateParts.length !== 3) continue; // Invalid date format

      // new Date(year, monthIndex, day)
      // dateParts[2] = year, dateParts[1] = month (1-based), dateParts[0] = day
      const dateObj = new Date(dateParts[2], dateParts[1] - 1, dateParts[0]);

      // Validate date
      if (isNaN(dateObj.getTime())) continue;

      items.push({
        dateObj: dateObj,
        dateStr: dateStr,
        description: cols[1],
        imageUrl: convertDriveLink(cols[2])
      });
    }

    return items;
  }

  function convertDriveLink(url) {
    // Regex to extract ID from various Drive URL formats
    const patterns = [
      /\/file\/d\/([^/]+)/,
      /id=([^&]+)/,
      /^([^/]+)$/ // If just the ID is pasted
    ];

    let id = null;
    for (const pattern of patterns) {
      const match = url.match(pattern);
      if (match && match[1]) {
        id = match[1];
        break;
      }
    }

    if (id) {
      return `https://lh3.googleusercontent.com/d/${id}`;
    }
    return url; // Return original if no ID found
  }

  function renderNews(items) {
    newsContainer.innerHTML = '';

    if (items.length === 0) {
      newsContainer.innerHTML = '<p class="subtitle">No hay noticias para mostrar.</p>';
      return;
    }

    items.forEach(item => {
      const card = document.createElement('article');
      card.className = 'news-card';

      // Format date nicely
      const options = { year: 'numeric', month: 'long', day: 'numeric' };
      const formattedDate = item.dateObj.toLocaleDateString('es-ES', options);

      card.innerHTML = `
        <div class="image-wrapper">
          <img src="${item.imageUrl}" alt="Imagen de la noticia" class="card-image" loading="lazy" onerror="this.onerror=null;this.src='https://via.placeholder.com/800x600?text=Imagen+No+Disponible';">
        </div>
        <div class="card-content">
          <time class="card-date" datetime="${item.dateObj.toISOString()}">${formattedDate}</time>
          <p class="card-description">${item.description}</p>
        </div>
      `;

      newsContainer.appendChild(card);
    });
  }
});
