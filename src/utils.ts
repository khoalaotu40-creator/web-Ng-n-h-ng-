import { ANSWERS } from './answers';

export interface Option {
  label: string;
  text: string;
  isCorrect?: boolean;
}

export interface Question {
  id: string;
  hash: string;
  text: string;
  options: Option[];
}

export interface Chapter {
  title: string;
  questions: Question[];
}

function fixVietnameseSpaces(text: string): string {
  let cleaned = text;

  // Single consonant splits (e.g. "c ủa", "t ại", "m ọi")
  const singleConsonantRegex = /(^|\s|[.,;:"'(\[])(b|c|ch|d|đ|g|gh|gi|h|k|kh|l|m|n|ng|ngh|nh|p|ph|q|qu|r|s|t|th|tr|v|x)\s+([a-zđáàảãạâấầẩẫậăắằẳẵặéèẻẽẹêếềểễệíìỉĩịóòỏõọôốồổỗộơớờởỡợúùủũụứừửữựýỳỷỹỵ]+)/gi;
  cleaned = cleaned.replace(singleConsonantRegex, '$1$2$3');

  // Multi-letter prefix splits (e.g. "chi ến", "đư ợc", "ho á")
  const multiPrefixes = [
    'đư', 'dư', 'ngư', 'khư', 'trư', 'như', 'cư', 'mư', 'sư', 'tư', 'thư', 'lư', 'chư', 'hư', 'phư', 
    'vi', 'chi', 'khi', 'thi', 'nhi', 'phi', 'di', 'đi', 'bi', 'li', 'mi', 'ni', 'gi',
    'ho', 'chu', 'tu', 'đo', 'to', 'so', 'lo', 'no', 'mo', 'kho', 'ngo', 'nho', 'pho', 'tho', 'tro', 'vo', 'xo'
  ];
  const prefixesStr = multiPrefixes.join('|');
  const multiRegex = new RegExp(`(^|\\s|[.,;:"'(\\[])(${prefixesStr})\\s+([áàảãạâấầẩẫậăắằẳẵặéèẻẽẹêếềểễệíìỉĩịóòỏõọôốồổỗộơớờởỡợúùủũụứừửữựýỳỷỹỵ][a-zđáàảãạâấầẩẫậăắằẳẵặéèẻẽẹêếềểễệíìỉĩịóòỏõọôốồổỗộơớờởỡợúùủũụứừửữựýỳỷỹỵ]*)`, 'gi');
  cleaned = cleaned.replace(multiRegex, '$1$2$3');

  // Fix some specific Capitalized anomalies (e.g. "T ẬP")
  cleaned = cleaned.replace(/(^|\s|[.,;:"'(\[])([A-ZĐ])\s+([A-ZĐÁÀẢÃẠÂẤẦẨẪẬĂẮẰẲẴẶÉÈẺẼẸÊẾỀỂỄỆÍÌỈĨỊÓÒỎÕỌÔỐỒỔỖỘƠỚỜỞỠỢÚÙỦŨỤỨỪỬỮỰÝỲỶỸỴ]+)/g, '$1$2$3');

  // A few manual edge case words just in case
  cleaned = cleaned.replace(/t\s+uyển/gi, 'tuyển').replace(/T\s+uyển/g, 'Tuyển');

  return cleaned;
}

export function parseQuestions(text: string): Chapter[] {
  text = fixVietnameseSpaces(text);
  
  const chapters: Chapter[] = [];
  let currentChapter: Chapter | null = null;
  let currentQuestion: Question | null = null;


  const lines = text.split('\n').map((l) => l.trim()).filter((l) => l);

  let qCount = 0;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Ignore page numbers
    if (line.match(/^\d+$/)) {
      continue;
    }

    if (line.match(/(CHƯƠNG)/i) && !line.match(/^\d+\./)) {
      let cleanTitle = line;
      if (line.includes('2 -II') || line.includes('2-II')) {
        cleanTitle = 'Chương 2 - Phần II';
      } else if (line.includes('3')) {
        cleanTitle = 'Chương 3';
      } else if (line.includes('2 -1') || line.includes('2-1')) {
        cleanTitle = 'Chương 2 - Phần I';
      }
      currentChapter = { title: cleanTitle, questions: [] };
      chapters.push(currentChapter);
      continue;
    }

    const qMatch = line.match(/^(\d+)\.\s*(.*)/);
    if (qMatch) {
      qCount++;
      currentQuestion = { 
        id: qMatch[1],
        hash: `q_${qCount}`,
        text: qMatch[2], 
        options: [] 
      };
      if (!currentChapter) {
        currentChapter = { title: 'Tổng hợp', questions: [] };
        chapters.push(currentChapter);
      }
      currentChapter.questions.push(currentQuestion);
      continue;
    }

    const isOptionLine = /^[a-dA-D][\.\)]\s/.test(line);
    
    if (isOptionLine) {
      const optionSegments = line.split(/\s+(?=[a-dA-D][\.\)]\s)/);
      for (const segment of optionSegments) {
        const segTrimmed = segment.trim();
        const oMatch = segTrimmed.match(/^([a-dA-D])[\.\)]\s*(.*)/);
        if (oMatch && currentQuestion) {
          currentQuestion.options.push({ label: oMatch[1].toUpperCase(), text: oMatch[2] });
        }
      }
    } else {
       if (currentQuestion) {
        if (currentQuestion.options.length === 0) {
          currentQuestion.text += ' ' + line;
        } else {
          currentQuestion.options[currentQuestion.options.length - 1].text += ' ' + line;
        }
      }
    }
  }

  chapters.forEach((chapter, chapterIndex) => {
    const chapterAnswers = ANSWERS[chapterIndex];
    if (chapterAnswers) {
      chapter.questions.forEach((q, qIndex) => {
        const correctLabel = chapterAnswers[qIndex]?.toUpperCase();
        if (correctLabel) {
          const opt = q.options.find(o => o.label === correctLabel);
          if (opt) opt.isCorrect = true;
        }
      });
    }
  });

  chapters.sort((a, b) => {
    const order = ['Chương 2 - Phần I', 'Chương 2 - Phần II', 'Chương 3'];
    const indexA = order.indexOf(a.title);
    const indexB = order.indexOf(b.title);
    if (indexA === -1 || indexB === -1) return 0;
    return indexA - indexB;
  });

  return chapters;
}
