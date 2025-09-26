const sidePanelState = new Map();


chrome.action.onClicked.addListener(async (tab) => {
  try {

    const tabId = tab.id;
    const isCurrentlyEnabled = sidePanelState.get(tabId) || false;

    if (isCurrentlyEnabled) {

      await chrome.sidePanel.setOptions({
        tabId: tabId,
        enabled: false
      });
      
      sidePanelState.set(tabId, false);

      console.log('Side panel disabled for tab:', tabId);
    } else {

      await chrome.sidePanel.setOptions({
        tabId: tabId,
        path: 'sidepanel.html',
        enabled: true
      });
      
      await chrome.sidePanel.open({
        tabId: tabId
      });
      
      sidePanelState.set(tabId, true);

      console.log('Side panel enabled and opened for tab:', tabId);
    }
  } catch (error) {

    console.error('Error toggling side panel:', error);
    
  }
});


// Clean up state when tabs are closed
chrome.tabs.onRemoved.addListener((tabId) => {
  sidePanelState.delete(tabId);
  console.log('Cleaned up state for closed tab:', tabId);
});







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

chrome.runtime.onInstalled.addListener(async () => {
  console.log('sideBar extension installed successfully');
  
  try {
    await chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
    console.log('Side panel behavior set successfully');
  } catch (error) {
    console.log('setPanelBehavior not available, using alternative approach');
  }
  
  // Setup time announcements
  setupTimeAlarms();
});

// Also setup time announcements when the service worker starts
chrome.runtime.onStartup.addListener(() => {
  setupTimeAlarms();
});
