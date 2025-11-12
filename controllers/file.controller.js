import File from '../model/file.model.js';
// No 'dotenv/config' needed, it's loaded in index.js

/**
 * Fetches a PDF from a URL, converts it to base64, and sends it to OpenRouter.
 * @param {string} prompt The text prompt for the AI.
 * @param {string} fileUrl The public URL of the file (e.g., from Cloudinary).
 * @returns {Promise<string>} The text response from the AI.
 */
async function generateAIContent(prompt, fileUrl) {
  try {
    // 1. Fetch the file and convert to base64
    const pdfResp = await fetch(fileUrl);
    if (!pdfResp.ok) {
      throw new Error(`Failed to fetch file: ${pdfResp.statusText}`);
    }
    const pdfArrayBuffer = await pdfResp.arrayBuffer();
    const pdfBase64 = Buffer.from(pdfArrayBuffer).toString('base64');

    // 2. Prepare the OpenRouter API request
    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${process.env.OPENROUTER_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        // Using a fast, reliable, and cheap model
        "model": "anthropic/claude-3-haiku", 
        
        // Setting a token limit to stay in the free tier
        "max_tokens": 2048, 

        "messages": [
          {
            "role": "user",
            "content": [
              {
                "type": "image_url",
                "image_url": {
                  "url": `data:application/pdf;base64,${pdfBase64}`
                }
              },
              {
                "type": "text",
                "text": prompt
              }
            ]
          }
        ]
      })
    });

    if (!response.ok) {
      const errorBody = await response.text();
      console.error('OpenRouter API Error:', errorBody);
      throw new Error(`OpenRouter API error: ${response.statusText}`);
    }

    const data = await response.json();
    
    if (!data.choices || !data.choices[0] || !data.choices[0].message) {
      console.error("Invalid response structure from OpenRouter:", data);
      throw new Error("Invalid response structure from AI.");
    }
    return data.choices[0].message.content;

  } catch (error) {
    console.error('Error in AI generation helper:', error);
    throw new Error('Failed to generate AI content.');
  }
}

// --- ALL YOUR FUNCTIONS MUST BE EXPORTED ---

export const uploadFile = async (req, res) => {
  const { title, description, subject } = req.body;
  if (!req.file) {
    return res.status(400).json({ message: 'Please upload a file' });
  }
  try {
    const newFile = new File({
      title,
      description,
      subject,
      fileUrl: req.file.path,
      cloudinaryPublicId: req.file.filename,
      createdBy: req.user._id,
    });
    const savedFile = await newFile.save();
    res.status(201).json(savedFile);
  } catch (error) {
    console.log("Error:", error);
    res.status(500).json({ message: 'Internal Server Error' });
  }
};

export const getAllFiles = async (req, res) => {
  try {
    let query = {};
    if (req.user.role === 'Teacher') { // Make sure this matches your DB (e.g., 'teacher')
      query.createdBy = req.user._id;
    }
    const files = await File.find(query).populate('createdBy', 'username'); // Changed to username
    res.status(200).json(files);
  } catch (error) {
    console.log("Error:", error);
    res.status(500).json({ message: 'Internal Server Error' });
  }
};

export const getFileById = async (req, res) => {
  try {
    const file = await File.findById(req.params.id).populate('createdBy', 'username'); // Changed to username
    if (!file) {
      return res.status(404).json({ message: 'File not found' });
    }
    res.status(200).json(file);
  } catch (error) {
    console.log("Error:", error);
    res.status(500).json({ message: 'Internal Server Error' });
  }
};

// --- SUMMARY FUNCTION (with NEW friendly prompt) ---
export const getFileSummary = async (req, res) => {
  try {
    const file = await File.findById(req.params.id);
    if (!file) {
      return res.status(404).json({ message: 'File not found' });
    }

    // --- NEW "NICE" PROMPT ---
    const prompt = `You are a helpful study assistant. Please write a friendly and clear summary of this document: "${file.title}".
    
    Start with a brief introduction, then list the main points as simple bullet points.
    
    Keep it conversational and easy to understand for someone new to the topic. Do not use markdown headings (like '#' or '##').`;
    
    // 1. Get the summary as a simple string
    const summaryString = await generateAIContent(prompt, file.fileUrl);
    
    // 2. REMOVED the JSON parsing logic
    
    // 3. Send the simple string response
    res.status(200).json({ summary: summaryString }); 
  } catch (error) {
    console.log("Error:", error);
    const errorMessage = error.message.includes('AI')
      ? error.message
      : 'Internal Server Error';
    res.status(500).json({ message: errorMessage });
  }
};

// --- QUIZ FUNCTION (Unchanged, still needs JSON) ---
export const getFileQuiz = async (req, res) => {
  try {
    const file = await File.findById(req.params.id);
    if (!file) {
      return res.status(404).json({ message: 'File not found' });
    }

    const prompt = `Based on the content of this document, generate a 5-question multiple-choice quiz.
      Return *ONLY* a valid JSON array in the following format. Do not include any other text, explanations, or markdown formatting.
      [
        {"question": "Your question here", "options": ["Option A", "Option B", "Option C", "Option D"], "answer": "The correct option text"},
        {"question": "Your next question", "options": ["Option 1", "Option 2", "Option 3"], "answer": "The correct option text"}
      ]`;
    
    const quizString = await generateAIContent(prompt, file.fileUrl);
    
    let quiz = [];
    try {
      const cleanJsonString = quizString.replace(/json/g, '').replace(/```/g, '').trim();
      quiz = JSON.parse(cleanJsonString);
    } catch (parseError) {
      console.error('Failed to parse AI quiz response:', parseError, 'Raw response:', quizString);
      throw new Error('AI generated an invalid quiz format. Please try again.');
    }

    res.status(200).json({ quiz });
  } catch (error) {
    console.log("Error:", error);
    const errorMessage = error.message.includes('AI') || error.message.includes('parse')
      ? error.message
      : 'Internal Server Error';
    res.status(500).json({ message: errorMessage });
  }
};
