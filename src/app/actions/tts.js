"use server"
import textToSpeech from '@google-cloud/text-to-speech';
import path from 'path'

export const tts = async(res)=> {
    const client = new textToSpeech.TextToSpeechClient({
        keyFilename: path.join(process.cwd(), 'config', 'tts_key.json'),
    });
  
    const request = {
        input: { text: res },
        // voice: { languageCode: 'en-US', name: 'en-US-Wavenet-D' },
        voice: { languageCode: 'hi-IN', name: 'hi-IN-Neural2-A' },
        audioConfig: { audioEncoding: 'MP3' },
    };

    try {
        const [response] = await client.synthesizeSpeech(request);
        const audioContent = response.audioContent;
        const base64Audio = audioContent.toString('base64');
        return `data:audio/mp3;base64,${base64Audio}`; 

    } catch (error) {
        console.error('Error synthesizing speech:', error);
    }
}