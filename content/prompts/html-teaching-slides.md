# Create Professional HTML Presentations with Presenter Mode

## Objective
Convert the provided course material into professional, interactive,
self-contained HTML presentations suitable for live classroom teaching.

## 1. Language and Content
- Create Persian slides with RTL layout.
- Keep technical terminology, code and commands in English where appropriate.
- Preserve the original material's accuracy, examples and teaching order.
- Use natural, clear Persian suitable for classroom instruction.
- Do not invent technical information or results.
- Create separate HTML files for each lesson, numbered according to the curriculum.

## 2. Visual Design
- Use a professional, minimalist academic design.
- Use a 16:9 presentation layout, based on 1440 × 810 resolution.
- Automatically scale slides to fit the browser window.
- Use a light background, dark navy typography and teal accents.
- Embed a high-quality Persian font such as Vazirmatn.
- Ensure large, readable typography suitable for projectors.
- Use meaningful diagrams, tables, comparisons, examples and code blocks.
- Keep code blocks LTR with proper formatting.
- Avoid overcrowded slides, excessive decoration and unnecessary animations.
- Include subtle slide numbering and a progress indicator.
- Ensure no content is clipped or overflows.

## 3. Presentation Structure
Each presentation should include, where appropriate:

1. Opening slide introducing the topic.
2. A motivating question or practical problem.
3. Conceptual explanations.
4. Step-by-step examples.
5. Practical demonstrations.
6. Student activity slides.
7. Interactive multiple-choice questions.
8. Summary and independent practice.

Adapt the number of slides to the complexity of the material.

## 4. Complete Speaker Notes — Essential

Every single slide must contain TWO separate types of presenter notes.

### A. Teaching Cues — راهنمای تدریس
Include concise instructions for the presenter covering:
- What to emphasize.
- What to demonstrate.
- Questions to ask students.
- Common misconceptions.
- Expected student responses.
- Relevant teaching tips.

### B. Full Read-Aloud Script — متن گفتار
Write the actual words the presenter can read directly to the audience.

- Use natural, conversational Persian.
- Write in first-person teaching language.
- Generally provide 70–120 words per slide, adjusting when necessary.
- Explain the concepts, examples and reasoning in sufficient detail.
- Include natural transitions between slides.
- Explain code and calculations verbally.
- Make the script understandable without additional preparation.
- Use short paragraphs suitable for reading while presenting.
- Do not substitute instructions or bullet-point reminders for actual speech.
- Avoid simply repeating the visible slide text.

Example of a teaching cue:
«از دانشجویان بخواهید تفاوت دو خروجی را پیدا کنند.»

Example of a read-aloud script:
«بیایید این دو خروجی رو کنار هم نگاه کنیم. فرض کنید هر دو برنامه
دقیقاً ورودی یکسانی دریافت کردن. به نظرتون چرا نتیجه‌ها متفاوت
شده؟ قبل از اینکه جواب رو ببینیم، چند لحظه به ترتیب اجرای
دستورها فکر کنید.»

Keep teaching cues and full scripts separately accessible.

## 5. Separate Presenter Window

Implement a fully functional presenter mode using a separate browser
window with synchronized navigation.

The presenter window must include:
- Current slide preview.
- Full read-aloud script in a large, scrollable reading area.
- Original teaching cues in a separate area.
- Current slide number and total slide count.
- Next slide title.
- Relevant terminology and teaching hints.
- Source material references.
- Previous and next controls.
- Adjustable speaker-note font size.
- Quiz answer reveal controls.
- Automatic scrolling reset when changing slides.

Use a two-column layout with approximately 60% of the width dedicated
to the speaking script and 40% to the preview and teaching cues.

Synchronize both windows using JavaScript postMessage.

The audience window must NEVER display presenter notes during normal
presentation mode.

## 6. Interactive Quizzes
Include meaningful multiple-choice questions based on the lesson.

- Allow selecting an answer.
- Hide the correct answer initially.
- Reveal the correct answer only on presenter command.
- Highlight the correct option.
- Display an explanation after revealing.
- Synchronize answer state between both windows.
- Provide separate read-aloud scripts for BEFORE and AFTER revealing
  the answer.
- Explain why the correct answer is correct and address likely mistakes.

## 7. Student Activity Slides

Whenever students should work independently or in groups, include
a dedicated activity slide that clearly specifies:

- Which course module or page to open.
- Which section to complete.
- Exact tasks to perform.
- Expected deliverables.
- How to verify successful completion.

Include spoken instructions in the presenter notes.

If multiple workshop tracks exist, clearly separate their instructions
and preserve their original order.

## 8. Keyboard Shortcuts

Implement the following controls:

P             Open separate presenter window
N             Toggle notes on the current screen
Right / Space Next slide
Left          Previous slide
Up / Down     Scroll presenter script
Home / End    First / last slide
F             Toggle fullscreen
O             Open slide overview
B             Jump to the next quiz
C             Reveal or hide quiz answer
R             Show source references
G             Toggle terminology explanations
Esc           Close overlays
?             Show keyboard shortcuts

Include clickable navigation controls that automatically hide during
the audience presentation.

## 9. Technical Requirements

- Use HTML5, CSS and vanilla JavaScript.
- Each presentation must be a standalone HTML file.
- Embed CSS, JavaScript, fonts and required images inside the HTML.
- Support completely offline operation.
- No CDN, external dependencies, installation or local server.
- Must work by double-clicking the HTML file.
- Support modern Chrome and Edge browsers.
- Support fullscreen, responsive scaling and touch navigation.
- Use UTF-8 encoding and proper Persian RTL formatting.
- Store slide metadata, scripts, cues and references in structured data.
- Preserve the current slide when navigating between presenter modes.

## 10. Delivery and Quality Assurance

Create a dedicated output folder containing all numbered HTML files
and provide a ZIP archive.

Before delivery, automatically verify:
- Every slide has complete speaking scripts and teaching cues.
- All navigation controls work.
- Presenter and audience windows synchronize correctly.
- Quiz answers and explanations are correct.
- All assets work offline.
- Persian text and English code display correctly.
- No overflowing, overlapping or clipped content exists.
- Presenter notes remain hidden from the audience.

Use a reusable template and deterministic generation script for
consistency and efficiency.

Deliver the actual working HTML files, not just instructions or
example source code.

## Source Material
[Attach your course material here]

## Curriculum and Presentation Order
[Insert your desired lesson order here]

## Intended Audience
[Describe your students and their experience level here]