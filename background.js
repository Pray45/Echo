// Let Chrome open the side panel directly when the extension icon or Alt+X (_execute_action) is triggered.
// Avoids async `await` before `chrome.sidePanel.open()` which expires the MV3 user gesture.
function configureSidePanel() {
  if (!chrome?.sidePanel?.setPanelBehavior) return;
  chrome.sidePanel
    .setPanelBehavior({ openPanelOnActionClick: true })
    .catch((error) => console.error('Failed to set side panel behavior:', error));
}

chrome.runtime.onInstalled.addListener(() => {
  configureSidePanel();
  setupTimeAlarms();
});

chrome.runtime.onStartup.addListener(() => {
  configureSidePanel();
  setupTimeAlarms();
});

configureSidePanel();







// Time announcement functionality
function announceTime() {
  const now = new Date();
  const hours = now.getHours();
  const minutes = now.getMinutes();
  
  // Convert to 12-hour format
  const displayHours = hours === 0 ? 12 : hours > 12 ? hours - 12 : hours;
  const ampm = hours >= 12 ? 'PM' : 'AM';
  
  let timeText;
  if (minutes === 0) {
    timeText = `It is ${displayHours} ${ampm}`;
  } else if (minutes === 30) {
    timeText = `It is ${displayHours} thirty ${ampm}`;
  }
  
  if (timeText) {
    chrome.tts.speak(timeText, {
      rate: 1.0,
      pitch: 1.0,
      volume: 0.8
    });
    console.log('Time announced:', timeText);
  }
}

function setupTimeAlarms() {
  // Clear existing alarms
  chrome.alarms.clear('timeAnnouncement');
  
  const now = new Date();
  const currentMinutes = now.getMinutes();
  
  // Calculate when to set the next alarm (at 0 or 30 minutes)
  let nextAlarmMinutes;
  if (currentMinutes < 30) {
    nextAlarmMinutes = 30 - currentMinutes;
  } else {
    nextAlarmMinutes = 60 - currentMinutes;
  }
  
  // Create alarm for the next 30-minute mark
  const nextAlarmTime = Date.now() + (nextAlarmMinutes * 60 * 1000);
  chrome.alarms.create('timeAnnouncement', {
    when: nextAlarmTime,
    periodInMinutes: 30
  });
  
  console.log(`Time announcement alarm set for ${nextAlarmMinutes} minutes from now`);
}

// Handle alarm events
chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === 'timeAnnouncement') {
    announceTime();
  }
});