// src/App.tsx
import { useState } from 'react';
import './App.css';
import { Tab, Tabs, TabList, TabPanel } from 'react-tabs';

// --- Interfaces for our data structures ---
interface InvestigatorSheet {
    Name: string;
    Occupation: string;
    Strength: number;
    Dexterity: number;
    Intelligence: number;
    Constitution: number;
    Appearance: number;
    Power: number;
    Size: number;
    Education: number;
    HitPointsCurrent: number;
    HitPointsMax: number;
    SanityCurrent: number;
    SanityMax: number;
    MagicPointsCurrent: number;
    MagicPointsMax: number;
    LuckCurrent: number;
    LuckMax: number;
    Skills: { [key: string]: number };
}

interface AuthSuccessMessage {
    type: 'authentication_success';
    investigators: string[];
}

interface CharacterDataMessage {
    type: 'character_data';
    data: InvestigatorSheet; 
}

type ServerMessage = AuthSuccessMessage | CharacterDataMessage;

function App() {
  const [status, setStatus] = useState('Enter the session code to begin.');
  const [code, setCode] = useState('');
  const [investigators, setInvestigators] = useState<string[]>([]);
  const [socket, setSocket] = useState<WebSocket | null>(null);
  const [characterData, setCharacterData] = useState<InvestigatorSheet | null>(null);

  const handleJoinSession = async () => {
    // ... (This function remains unchanged)
    if (code.length !== 4) {
      setStatus('Please enter a valid 4-character code.');
      return;
    }
    setStatus('Validating code...');
    try {
      const response = await fetch('/api/session/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: code.toUpperCase() }),
      });
      if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        const errorMsg = errorData?.error || 'Invalid session code.';
        setStatus(errorMsg);
        return;
      }
      const data = await response.json();
      if (data.status === 'valid') {
        setStatus('Code valid! Establishing WebSocket connection...');
        connectWebSocket(code.toUpperCase());
      } else {
        setStatus('Invalid session code. Please try again.');
      }
    } catch (error) {
      setStatus('Could not connect to the Keeper\'s session.');
    }
  };

  const handleSelectInvestigator = (name: string) => {
    // ... (This function remains unchanged)
    if (socket) {
      setStatus(`Selecting ${name}...`);
      const message = {
        type: 'select_investigator',
        investigatorName: name,
      };
      socket.send(JSON.stringify(message));
    }
  };

  // --- NEW: A function to handle saving stat changes ---
  const handleSaveChanges = () => {
    if (socket && characterData) {
      const updatePayload = {
        type: 'update_stats',
        stats: {
          HitPointsCurrent: characterData.HitPointsCurrent,
          SanityCurrent: characterData.SanityCurrent,
          MagicPointsCurrent: characterData.MagicPointsCurrent,
          LuckCurrent: characterData.LuckCurrent,
        },
      };
      socket.send(JSON.stringify(updatePayload));
      setStatus('Changes sent to the Keeper...');
      // The status will be cleared when the server sends back the updated sheet
    }
  };

  // --- NEW: A generic handler to update the character data state as the user types ---
  const handleStatChange = (stat: keyof InvestigatorSheet, value: string) => {
    if (characterData) {
      const numValue = parseInt(value, 10) || 0; // Convert input to number, default to 0
      setCharacterData({ ...characterData, [stat]: numValue });
    }
  };

  const connectWebSocket = (authCode: string) => {
    // ... (This function remains unchanged)
    const newSocket = new WebSocket('ws://localhost:7777');
    newSocket.binaryType = 'arraybuffer';
    newSocket.onopen = () => {
        setStatus('Authenticating WebSocket...');
        newSocket.send(JSON.stringify({ type: 'authenticate', code: authCode }));
    };
    newSocket.onmessage = async (event) => {
        try {
            let jsonString: string;
            if (event.data instanceof ArrayBuffer) {
                jsonString = new TextDecoder().decode(event.data);
            } else {
                jsonString = event.data;
            }
            const message: ServerMessage = JSON.parse(jsonString);
            if (message.type === 'authentication_success') {
                setStatus('Choose your investigator:');
                setInvestigators(message.investigators);
            } else if (message.type === 'character_data') {
                setStatus('Character sheet updated.'); // Provide feedback
                setCharacterData(message.data);
            }
        } catch (e) {
            console.log("A non-JSON message was received and ignored.", e);
        }
    };
    newSocket.onerror = (err) => {
        console.error('WebSocket Error:', err);
        setStatus('Connection failed.');
    };
    newSocket.onclose = () => setStatus('Disconnected from the session.');
    setSocket(newSocket);
  };

  const renderLogin = () => (
    // ... (This function remains unchanged)
    <>
      <input type="text" placeholder="CODE" maxLength={4} value={code}
        onChange={(e) => setCode(e.target.value)}
        style={{ textTransform: 'uppercase' }}/>
      <button onClick={handleJoinSession}>Join Session</button>
    </>
  );

  const renderCharacterSelection = () => (
    // ... (This function remains unchanged)
    <ul>
      {investigators.map(name => (
        <li key={name}>
          <button onClick={() => handleSelectInvestigator(name)}>{name}</button>
        </li>
      ))}
    </ul>
  );

  // --- MODIFIED: This function now renders editable fields ---
  const renderCharacterSheet = () => {
    if (!characterData) return null;

    return (
        <div className="sheet-container">
            <header className="sheet-header">
                <h2>{characterData.Name}</h2>
                <p>{characterData.Occupation}</p>
            </header>
            <Tabs>
              <TabList>
                <Tab>Stats</Tab>
                <Tab>Skills</Tab>
                <Tab>Notes</Tab>
              </TabList>
              <TabPanel>
                <div className="stats-grid">
                    <div className="stat-box">
                        <label>HP</label>
                        <div>
                            <input type="number" value={characterData.HitPointsCurrent} 
                                  onChange={(e) => handleStatChange('HitPointsCurrent', e.target.value)} /> / {characterData.HitPointsMax}
                        </div>
                    </div>
                    <div className="stat-box">
                        <label>Sanity</label>
                        <div>
                            <input type="number" value={characterData.SanityCurrent}
                                  onChange={(e) => handleStatChange('SanityCurrent', e.target.value)} /> / {characterData.SanityMax}
                        </div>
                    </div>
                    <div className="stat-box">
                        <label>MP</label>
                        <div>
                            <input type="number" value={characterData.MagicPointsCurrent}
                                  onChange={(e) => handleStatChange('MagicPointsCurrent', e.target.value)} /> / {characterData.MagicPointsMax}
                        </div>
                    </div>
                    <div className="stat-box">
                        <label>Luck</label>
                        <div>
                            <input type="number" value={characterData.LuckCurrent}
                                  onChange={(e) => handleStatChange('LuckCurrent', e.target.value)} /> / {characterData.LuckMax}
                        </div>
                    </div>
                </div>

                <button onClick={handleSaveChanges} style={{width: '100%', marginBottom: '1rem'}}>Save Changes</button>

                <h3>Characteristics</h3>
                {/* Characteristics remain static for now */}
                <div className="stats-grid characteristics">
                    <div className="stat-box">STR: {characterData.Strength}</div>
                    <div className="stat-box">CON: {characterData.Constitution}</div>
                    <div className="stat-box">SIZ: {characterData.Size}</div>
                    <div className="stat-box">DEX: {characterData.Dexterity}</div>
                    <div className="stat-box">APP: {characterData.Appearance}</div>
                    <div className="stat-box">INT: {characterData.Intelligence}</div>
                    <div className="stat-box">POW: {characterData.Power}</div>
                    <div className="stat-box">EDU: {characterData.Education}</div>
                </div>
              </TabPanel>
              <TabPanel>
                <h3>Skills</h3>
                <ul className="skills-list">
                    {Object.entries(characterData.Skills).map(([skill, value]) => (
                        <li key={skill}>
                            <span>{skill}</span>
                            <span>{value}%</span>
                        </li>
                    ))}
                </ul>
              </TabPanel>
            </Tabs>
        </div>
    );
  };

  return (
    <div className="container">
      <h1>Keeper's Realm</h1>
      <p>{status}</p>
      {!socket && renderLogin()}
      {socket && investigators.length > 0 && !characterData && renderCharacterSelection()}
      {characterData && renderCharacterSheet()}
    </div>
  );
}

export default App;