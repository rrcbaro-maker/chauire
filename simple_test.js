const toolLoader = require('./tool_loader');
const fs = require('fs');

try {
  console.log('Initializing tools...');
  const tools = toolLoader.initializeToolsJson();
  
  console.log('Tools config:', Object.keys(tools));
  console.log('Tools JSON path:', toolLoader.toolsJsonPath);
  console.log('Settings dir:', toolLoader.settingsDir);
  
  const toolsJsonExists = fs.existsSync(toolLoader.toolsJsonPath);
  console.log('Tools JSON file exists:', toolsJsonExists);
  
  if (toolsJsonExists) {
    const content = fs.readFileSync(toolLoader.toolsJsonPath, 'utf-8');
    console.log('Tools JSON content (first 200 chars):', content.substring(0, 200));
  }
  
  console.log('✅ Test passed');
} catch (error) {
  console.error('❌ Error:', error.message);
  console.error(error.stack);
}
