const toolLoader = require('./tool_loader');
const toolsImpl = require('./tools_impl');

async function testTools() {
  console.log('🧪 Testing Tool System\n');

  console.log('=== Test 1: Initialize Tools ===');
  try {
    const tools = toolLoader.initializeToolsJson();
    console.log('✅ Tools initialized successfully');
    console.log('Available tools:', Object.keys(tools).join(', '));
  } catch (error) {
    console.error('❌ Failed to initialize tools:', error.message);
    return;
  }

  console.log('\n=== Test 2: DateTime Tool ===');
  try {
    const now = await toolsImpl.dateTime({ action: 'now' });
    console.log('✅ Current date/time:', now);
  } catch (error) {
    console.error('❌ DateTime tool failed:', error.message);
  }

  console.log('\n=== Test 3: Web Search Tool ===');
  try {
    const results = await toolsImpl.webSearch({ query: 'JavaScript', limit: 2 });
    console.log('✅ Web search results:');
    console.log(results);
  } catch (error) {
    console.error('❌ Web search failed:', error.message);
  }

  console.log('\n=== Test 4: Execute Code Tool ===');
  try {
    const result = await toolsImpl.executeCode({
      code: '2 + 2'
    });
    console.log('✅ Code execution result:', result);
  } catch (error) {
    console.error('❌ Code execution failed:', error.message);
  }

  console.log('\n=== Test 5: Fetch Website Tool ===');
  try {
    console.log('⏳ Fetching website (this may take a moment)...');
    const content = await toolsImpl.fetchWebsite({
      url: 'https://example.com',
      maxDepth: 1,
      timeout: 10
    });
    console.log('✅ Website content fetched:');
    console.log(content.substring(0, 200) + '...');
  } catch (error) {
    console.error('❌ Fetch website failed:', error.message);
  }

  console.log('\n=== All tests completed ===');
}

testTools();
