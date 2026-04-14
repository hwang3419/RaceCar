import React, { useState, useEffect } from 'react';
import { Trophy, Play, Star, Settings, Lightbulb, PawPrint } from 'lucide-react';
import { sounds } from './utils/sounds';

const TARGET_DISTANCE = 1000;
const ANIMALS = ['🐻', '🦊', '🐰', '🐼', '🐯', '🦁', '🐧', '🦄', '🐶', '🐱', '🐭', '🐹', '🐨', '🐮', '🐷', '🐸', '🐵', '🐔', '🦆', '🦉', '🐺', '🐗', '🐴', '🐝', '🐛', '🦋', '🐞', '🐢', '🐍', '🦑', '🦀', '🐠', '🐬', '🐳', '🐊', '🐆', '🦓', '🐪'];
const VEHICLES = ['🏎️', '✈️', '🚂', '🚁', '🚀', '🛸', '🚤', '🏍️', '🚜', '🚌', '🚒', '🚓'];

type Operator = '+' | '-';
type OpMode = '+' | '-' | 'both';

interface Question {
  a: number;
  b: number;
  op: Operator;
  answer: number;
}

const generateQuestion = (opMode: OpMode, maxRange: number): Question => {
  const chosenOp: Operator = opMode === 'both' ? (Math.random() > 0.5 ? '+' : '-') : opMode;
  let a, b, answer;
  if (chosenOp === '+') {
    a = Math.floor(Math.random() * maxRange) + 1;
    b = Math.floor(Math.random() * maxRange) + 1;
    answer = a + b;
  } else {
    a = Math.floor(Math.random() * maxRange) + 5;
    b = Math.floor(Math.random() * a);
    answer = a - b;
  }
  return { a, b, op: chosenOp, answer };
};

const pickVehicleChoices = (ownedVehicles: string[]) => {
  const lockedVehicles = VEHICLES.filter((vehicle) => !ownedVehicles.includes(vehicle));
  const candidatePool = lockedVehicles.length >= 3
    ? lockedVehicles
    : [...lockedVehicles, ...ownedVehicles.filter((vehicle) => !lockedVehicles.includes(vehicle))];

  return [...candidatePool]
    .sort(() => Math.random() - 0.5)
    .slice(0, Math.min(3, candidatePool.length));
};

const VisualHint: React.FC<{ question: Question; targetAnimal: string }> = ({ question, targetAnimal }) => {
  const { a, b, op } = question;
  const iconA = targetAnimal;
  const iconB = ANIMALS.find((x) => x !== targetAnimal) || '🐰';

  const topIcon = iconA;
  const bottomIcon = iconB;

  const maxVal = Math.max(a, b);
  const sizeClass = maxVal > 50 ? '0.6rem' : maxVal > 30 ? '0.9rem' : maxVal > 15 ? '1.2rem' : maxVal > 10 ? '1.8rem' : '2.4rem';

  const renderRow = (count: number, icon: string, offset: number) => {
    return (
      <div style={{ display: 'flex', justifyContent: 'flex-end', whiteSpace: 'nowrap' }}>
        {Array.from({ length: count }).map((_, i) => {
          const gridPos = offset + i;
          const showGap = gridPos > 0 && gridPos % 5 === 0;
          return (
            <span
              key={i}
              style={{
                fontSize: sizeClass,
                marginLeft: showGap ? (maxVal > 30 ? '8px' : '15px') : '2px',
                display: 'inline-block',
                width: '1.2em',
                textAlign: 'center',
              }}
            >
              {icon}
            </span>
          );
        })}
      </div>
    );
  };

  const topOffset = maxVal === a ? 0 : maxVal - a;
  const bottomOffset = maxVal === b ? 0 : maxVal - b;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%', padding: '10px 0' }}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '8px', minWidth: 'fit-content', padding: '0 5px' }}>
        {renderRow(a, topIcon, topOffset)}
        <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
          <span style={{ fontSize: '1.8rem', fontWeight: 900, color: 'var(--accent)' }}>{op}</span>
          {renderRow(b, bottomIcon, bottomOffset)}
        </div>
        <div style={{ borderTop: '3px solid rgba(255,255,255,0.3)', width: '100%', marginTop: '5px' }} />
      </div>
    </div>
  );
};

const App: React.FC = () => {
  const [gameState, setGameState] = useState<'start' | 'playing' | 'finished'>('start');
  const [totalPoints, setTotalPoints] = useState(() => {
    const saved = localStorage.getItem('racecar_totalPoints');
    return saved ? parseInt(saved, 10) : 0;
  });
  const [distance, setDistance] = useState(0);
  const [opMode, setOpMode] = useState<OpMode>(() => {
    const saved = localStorage.getItem('racecar_opMode');
    return (saved as OpMode) || 'both';
  });
  const [maxRange, setMaxRange] = useState(() => {
    const saved = localStorage.getItem('racecar_maxRange');
    return saved ? parseInt(saved, 10) : 10;
  });
  const [showSettings, setShowSettings] = useState(false);
  const [unlockedAnimals, setUnlockedAnimals] = useState<string[]>(() => {
    const saved = localStorage.getItem('racecar_unlockedAnimals');
    return saved ? JSON.parse(saved) : [];
  });
  const [equippedBadge, setEquippedBadge] = useState<string | null>(() => {
    return localStorage.getItem('racecar_equippedBadge') || null;
  });
  const [unlockedVehicles, setUnlockedVehicles] = useState<string[]>(() => {
    const saved = localStorage.getItem('racecar_unlockedVehicles');
    return saved ? JSON.parse(saved) : ['🏎️'];
  });
  const [equippedVehicle, setEquippedVehicle] = useState<string>(() => {
    return localStorage.getItem('racecar_equippedVehicle') || '🏎️';
  });
  const [targetAnimal, setTargetAnimal] = useState<string>('🐻');
  const [showAnimalCollection, setShowAnimalCollection] = useState(false);
  const [showVehicleCollection, setShowVehicleCollection] = useState(false);
  const [carStatus, setCarStatus] = useState<'normal' | 'broken'>('normal');
  const [vehicleChoices, setVehicleChoices] = useState<string[]>([]);
  const [showVehicleChoice, setShowVehicleChoice] = useState(false);
  const [newVehicle, setNewVehicle] = useState<string | null>(null);
  const [newBadge, setNewBadge] = useState<string | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [showWheel, setShowWheel] = useState(false);
  const [wheelSpinDeg, setWheelSpinDeg] = useState(0);
  const [isSpinning, setIsSpinning] = useState(false);
  const [wheelReward, setWheelReward] = useState<number | null>(null);
  const [question, setQuestion] = useState<Question>(generateQuestion('both', 10));
  const [input, setInput] = useState('');
  const [streak, setStreak] = useState(0);
  const [questionStartTime, setQuestionStartTime] = useState(Date.now());
  const [speedMultiplier, setSpeedMultiplier] = useState(1);
  const [isWrong, setIsWrong] = useState(false);

  // Stats for the end screen
  const [correctCount, setCorrectCount] = useState(0);
  const [fastAnswers, setFastAnswers] = useState(0);

  const finishDistance = Math.min(distance, TARGET_DISTANCE);
  const carProgress = (finishDistance / TARGET_DISTANCE) * 85; // leave room on right

  useEffect(() => {
    if (gameState === 'playing') {
      setQuestionStartTime(Date.now());
    }
  }, [question, gameState]);

  useEffect(() => {
    localStorage.setItem('racecar_totalPoints', totalPoints.toString());
  }, [totalPoints]);

  useEffect(() => {
    localStorage.setItem('racecar_unlockedAnimals', JSON.stringify(unlockedAnimals));
  }, [unlockedAnimals]);

  useEffect(() => {
    if (equippedBadge) {
      localStorage.setItem('racecar_equippedBadge', equippedBadge);
    } else {
      localStorage.removeItem('racecar_equippedBadge');
    }
  }, [equippedBadge]);

  useEffect(() => {
    localStorage.setItem('racecar_unlockedVehicles', JSON.stringify(unlockedVehicles));
  }, [unlockedVehicles]);

  useEffect(() => {
    localStorage.setItem('racecar_equippedVehicle', equippedVehicle);
  }, [equippedVehicle]);

  useEffect(() => {
    if (!unlockedVehicles.includes(equippedVehicle)) {
      setEquippedVehicle(unlockedVehicles[0] || '🏎️');
    }
  }, [equippedVehicle, unlockedVehicles]);

  useEffect(() => {
    localStorage.setItem('racecar_opMode', opMode);
    localStorage.setItem('racecar_maxRange', maxRange.toString());
  }, [opMode, maxRange]);

  useEffect(() => {
    const handleContextMenu = (e: Event) => e.preventDefault();
    window.addEventListener('contextmenu', handleContextMenu);
    return () => window.removeEventListener('contextmenu', handleContextMenu);
  }, []);

  useEffect(() => {
    if (gameState === 'playing') {
      setQuestion(generateQuestion(opMode, maxRange));
      setInput('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [opMode, maxRange]);

  useEffect(() => {
    if (gameState === 'playing' && distance >= TARGET_DISTANCE) {
      setGameState('finished');

      const sessionScore = correctCount * 10 + fastAnswers * 50 + streak * 5;
      setTotalPoints(p => p + sessionScore + 1000);

      const isNewAnimal = !unlockedAnimals.includes(targetAnimal);
      if (isNewAnimal) {
        setUnlockedAnimals(prev => [...prev, targetAnimal]);
        setNewBadge(targetAnimal);
      } else {
        setNewBadge(null);
      }

      const choices = pickVehicleChoices(unlockedVehicles);
      setVehicleChoices(choices);
      setShowVehicleChoice(choices.length > 0);
      setNewVehicle(null);
      if (isNewAnimal) {
        sounds.playUnlock();
      } else {
        sounds.playWin();
      }

      if (Math.random() < 0.3) {
        setShowWheel(true);
      }
    }
  }, [distance, gameState, targetAnimal, unlockedAnimals, unlockedVehicles, correctCount, fastAnswers, streak]);

  const unlockVehicle = (vehicle: string) => {
    const isNewUnlock = !unlockedVehicles.includes(vehicle);

    if (isNewUnlock) {
      setUnlockedVehicles((prev) => [...prev, vehicle]);
      setNewVehicle(vehicle);
      sounds.playUnlock();
    } else {
      setNewVehicle(null);
      sounds.playClick();
    }

    setEquippedVehicle(vehicle);
    setShowVehicleChoice(false);
  };

  const spinWheel = () => {
    if (isSpinning) return;
    setIsSpinning(true);
    setWheelReward(null);
    let ticks = 0;
    const tickInterval = setInterval(() => {
      sounds.playWheelTick();
      ticks++;
      if (ticks >= 15) clearInterval(tickInterval);
    }, 200);

    const extraDeg = Math.floor(Math.random() * 360) + 360 * 5;
    setWheelSpinDeg(prev => prev + extraDeg);

    setTimeout(() => {
      clearInterval(tickInterval);
      const possibleRewards = [100, 200, 500, 1000];
      const reward = possibleRewards[Math.floor(Math.random() * possibleRewards.length)];
      setWheelReward(reward);
      setTotalPoints(p => p + reward);
      sounds.playWheelWin();
      setIsSpinning(false);
    }, 3000);
  };

  const handleInput = (val: string) => {
    if (gameState !== 'playing') return;

    sounds.playClick();

    if (val === 'clear') {
      setInput('');
      return;
    }

    const newInput = input + val;
    if (newInput.length > String(question.answer).length + 1) return;
    setInput(newInput);
  };

  const handleSubmit = () => {
    if (gameState !== 'playing' || input === '') return;

    const numInput = parseInt(input, 10);
    if (numInput === question.answer) {
      sounds.playCorrect();
      setCarStatus('normal');
      setIsWrong(false);

      const timeTaken = (Date.now() - questionStartTime) / 1000;
      const isFast = timeTaken <= 3;

      let points = 50;
      if (isFast) {
        points += 30;
        setFastAnswers(f => f + 1);
      }
      points += Math.min(streak * 10, 50);

      points = points * speedMultiplier;

      setSpeedMultiplier(1);
      setStreak(s => s + 1);
      setCorrectCount(c => c + 1);

      setDistance(d => d + points);

      setInput('');
      setShowHint(false);
      setQuestion(generateQuestion(opMode, maxRange));

    } else {
      sounds.playWrong();
      setIsWrong(true);
      setStreak(0);
      setCarStatus('broken');
      setTimeout(() => {
        setInput('');
        setIsWrong(false);
      }, 500);
    }
  };

  const startGame = () => {
    sounds.playClick();
    setDistance(0);
    setStreak(0);
    setSpeedMultiplier(1);
    setCorrectCount(0);
    setFastAnswers(0);
    setCarStatus('normal');
    setShowHint(false);
    setShowVehicleChoice(false);
    setVehicleChoices([]);
    setNewVehicle(null);
    setNewBadge(null);

    setTargetAnimal(ANIMALS[Math.floor(Math.random() * ANIMALS.length)]);

    setQuestion(generateQuestion(opMode, maxRange));
    setGameState('playing');
  };

  return (
    <div className="game-container">
      {/* TOTAL POINTS OVERLAY */}
      <div style={{ position: 'absolute', top: '10px', left: '50%', transform: 'translateX(-50%)', background: 'rgba(0,0,0,0.5)', padding: '5px 20px', borderRadius: '20px', color: '#fbbf24', fontSize: '1.2rem', fontWeight: 800, zIndex: 100, border: '1px solid var(--glass-border)', backdropFilter: 'blur(10px)' }}>
        Total Points: {totalPoints}
      </div>
      {/* Settings Button */}
      <button
        onClick={() => { sounds.playClick(); setShowSettings(true); }}
        style={{ position: 'absolute', top: '20px', right: '20px', background: 'var(--panel-bg)', color: 'var(--text-main)', border: '1px solid var(--glass-border)', borderRadius: '50%', padding: '10px', cursor: 'pointer', zIndex: 100 }}
      >
        <Settings size={28} />
      </button>

      {/* Vehicle Collection Button */}
      <button
        onClick={() => { sounds.playClick(); setShowVehicleCollection(true); }}
        style={{ position: 'absolute', top: '20px', right: '75px', background: 'var(--panel-bg)', color: '#fbbf24', border: '1px solid var(--glass-border)', borderRadius: '50%', padding: '10px', cursor: 'pointer', zIndex: 100 }}
      >
        <Trophy size={28} />
      </button>

      {/* Animal Collection Button */}
      <button
        onClick={() => { sounds.playClick(); setShowAnimalCollection(true); }}
        style={{ position: 'absolute', top: '20px', right: '130px', background: 'var(--panel-bg)', color: '#34d399', border: '1px solid var(--glass-border)', borderRadius: '50%', padding: '10px', cursor: 'pointer', zIndex: 100 }}
      >
        <PawPrint size={28} />
      </button>

      {/* HEADER */}
      <div className="glass-panel header-stats">
        <div className="stat-item">
          <span className="stat-label">Distance</span>
          <span className="stat-value">{finishDistance}m <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>/ {TARGET_DISTANCE}m</span></span>
        </div>
        <div className="stat-item">
          <span className="stat-label">Streak</span>
          <span className="stat-value streak-fire">🔥 {streak}</span>
        </div>
        <div className="stat-item">
          <span className="stat-label">Speed Buff</span>
          <span className="stat-value" style={{ color: speedMultiplier > 1 ? '#10b981' : '#94a3b8' }}>
            {speedMultiplier}x
          </span>
        </div>
      </div>

      {/* TRACK AREA */}
      <div className="glass-panel track-container">
        <div className="track-road">
          <div className={`track-lines ${gameState === 'playing' ? 'moving' : ''}`}></div>
        </div>
        <div className={`car ${gameState === 'playing' && carStatus === 'normal' ? 'car-driving' : ''}`} style={{ left: `${carProgress}%` }}>
          <span className={carStatus === 'broken' ? 'broken-emoji' : ''}>{equippedVehicle}</span>
          {equippedBadge && (
            <span style={{ position: 'absolute', right: '-15px', top: '-15px', fontSize: '1.2rem', background: 'rgba(255,255,255,0.1)', borderRadius: '50%', padding: '4px', backdropFilter: 'blur(8px)', border: '1px solid rgba(255,255,255,0.2)' }}>
              {equippedBadge}
            </span>
          )}
          {carStatus === 'broken' && <span className="car-smoke">💨</span>}
        </div>
        <div className="finish-line">{targetAnimal}</div>
      </div>

      {/* PLAYING STATE */}
      {gameState === 'playing' && (
        <>
          <div className="problem-area">
            {/* Hint Button */}
            <div style={{ width: '100%', maxWidth: '400px', display: 'flex', justifyContent: 'flex-end', marginBottom: '-10px' }}>
              <button
                onClick={() => {
                  if (totalPoints >= 50 && !showHint) {
                    setTotalPoints(p => p - 50);
                    setShowHint(true);
                    sounds.playClick();
                  } else if (totalPoints < 50 && !showHint) {
                    sounds.playWrong();
                  }
                }}
                style={{ display: 'flex', alignItems: 'center', gap: '5px', padding: '8px 12px', background: showHint ? 'var(--panel-bg)' : 'var(--accent)', color: showHint ? 'var(--text-muted)' : 'white', border: '1px solid var(--glass-border)', borderRadius: '12px', cursor: showHint ? 'default' : 'pointer', opacity: (totalPoints < 50 && !showHint) ? 0.5 : 1 }}
              >
                <Lightbulb size={20} />
                <span style={{ fontWeight: 800 }}>-50</span>
              </button>
            </div>

            {showHint && (
              <div style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100dvh', background: 'rgba(0,0,0,0.85)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '15px' }} onClick={() => setShowHint(false)}>
                <div className="hint-card glass-panel" style={{ padding: '20px', color: '#fbbf24', textAlign: 'center', fontSize: '1.2rem', width: 'fit-content', maxWidth: '95vw', maxHeight: '95vh', overflowY: 'auto' }} onClick={e => e.stopPropagation()}>
                  <div style={{ marginBottom: '15px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div><strong style={{ color: '#fff' }}>🧩 图形辅助:</strong></div>
                    <button onClick={() => setShowHint(false)} style={{ background: 'transparent', border: 'none', color: 'rgba(255,255,255,0.5)', fontSize: '2rem', cursor: 'pointer', lineHeight: 1 }}>&times;</button>
                  </div>
                  <div style={{ marginTop: '10px' }}>
                    <VisualHint question={question} targetAnimal={targetAnimal} />
                  </div>
                  <button onClick={() => setShowHint(false)} style={{ width: '100%', marginTop: '20px', padding: '15px', background: 'var(--primary)', color: 'white', border: 'none', borderRadius: '12px', fontSize: '1.2rem', fontWeight: 800, cursor: 'pointer', boxShadow: '0 4px 15px rgba(59, 130, 246, 0.4)' }}>我明白了！</button>
                </div>
              </div>
            )}

            <div className="math-problem">
              <span>{question.a}</span>
              <span style={{ color: 'var(--primary)' }}>{question.op}</span>
              <span>{question.b}</span>
              <span>=</span>
              <div className={`answer-input ${isWrong ? 'wrong' : ''}`}>
                <span style={{ lineHeight: '82px' }}>{input}</span>
              </div>
            </div>

            <div className="numpad">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(num => (
                <button key={num} className="num-btn" onClick={() => handleInput(num.toString())}>
                  {num}
                </button>
              ))}
              <button className="num-btn clear" onClick={() => handleInput('clear')}>C</button>
              <button className="num-btn zero" onClick={() => handleInput('0')}>0</button>
              <button className="num-btn submit" style={{ background: 'var(--secondary)', color: 'white', fontWeight: 'bold' }} onClick={handleSubmit}>✓</button>
            </div>
          </div>
        </>
      )}

      {/* START SCREEN */}
      {gameState === 'start' && (
        <div className="problem-area glass-panel" style={{ flex: 1 }}>
          <h1 className="pixel-font" style={{ fontSize: '2.5rem', color: 'var(--accent)', marginBottom: '5px' }}>Math Racing</h1>
          <p style={{ fontSize: '1rem', color: 'var(--text-muted)', marginBottom: '20px', textAlign: 'center' }}>
            Answer quickly to boost your speed! 🏎️💨🐻
          </p>

          <button
            style={{ padding: '15px 60px', fontSize: '1.5rem', fontWeight: 800, background: 'var(--primary)', color: 'white', border: 'none', borderRadius: '12px', cursor: 'pointer', boxShadow: '0 4px 15px rgba(59, 130, 246, 0.4)' }}
            onClick={startGame}
          >
            <Play style={{ display: 'inline-block', verticalAlign: 'middle', marginRight: '10px' }} />
            GO!
          </button>
        </div>
      )}

      {/* END SCREEN */}
      {gameState === 'finished' && (
        <div className="problem-area glass-panel" style={{ flex: 1, position: 'relative' }}>

          {newBadge && (
            <div className="badge-unlock" style={{ fontSize: '4rem', marginBottom: '10px' }}>
              {newBadge}
            </div>
          )}

          {!newBadge && newVehicle && (
            <div className="badge-unlock" style={{ fontSize: '4rem', marginBottom: '10px' }}>
              {newVehicle}
            </div>
          )}

          <h1 className="pixel-font" style={{ fontSize: '3rem', color: 'var(--secondary)', marginBottom: '10px' }}>You Win! 🎉</h1>
          {newBadge ? (
            <p style={{ fontSize: '1.5rem', marginBottom: '20px', color: '#fbbf24', fontWeight: 'bold' }}>New Badge Unlocked: {newBadge}! ⭐</p>
          ) : newVehicle ? (
            <p style={{ fontSize: '1.5rem', marginBottom: '20px', color: '#fbbf24', fontWeight: 'bold' }}>New Vehicle Unlocked: {newVehicle}! ⭐</p>
          ) : (
            <p style={{ fontSize: '1.5rem', marginBottom: '20px' }}>The {targetAnimal} is safe! ❤️</p>
          )}

          <div style={{ display: 'flex', gap: '30px', marginBottom: '30px' }}>
            <div className="stat-item">
              <span className="stat-label">Correct</span>
              <span className="stat-value" style={{ color: 'white' }}>{correctCount}</span>
            </div>
            <div className="stat-item">
              <span className="stat-label">Fast Answers</span>
              <span className="stat-value" style={{ color: 'var(--accent)' }}>{fastAnswers} ⚡</span>
            </div>
            <div className="stat-item">
              <span className="stat-label">Max Streak</span>
              <span className="stat-value" style={{ color: '#fb923c' }}>{streak} 🔥</span>
            </div>
          </div>

          <button
            style={{ padding: '15px 40px', fontSize: '1.5rem', fontWeight: 800, background: 'var(--secondary)', color: 'white', border: 'none', borderRadius: '12px', cursor: 'pointer', boxShadow: '0 4px 15px rgba(16, 185, 129, 0.4)' }}
            onClick={startGame}
            disabled={showVehicleChoice}
          >
            Play Again
          </button>
        </div>
      )}

      {/* VEHICLE CHOICE MODAL */}
      {showVehicleChoice && (
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.78)', zIndex: 260, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
          <div className="glass-panel" style={{ padding: '30px', width: '100%', maxWidth: '520px', display: 'flex', flexDirection: 'column', gap: '20px', alignItems: 'center', textAlign: 'center' }}>
            <h2 className="pixel-font" style={{ color: '#fbbf24', fontSize: '1.4rem' }}>Choose A New Ride</h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '1rem' }}>每局结束可选 1 台新载具，选中后会自动装备。</p>

            <div className="vehicle-choice-grid">
              {vehicleChoices.map((vehicle) => {
                const isOwned = unlockedVehicles.includes(vehicle);
                return (
                  <button
                    key={vehicle}
                    onClick={() => unlockVehicle(vehicle)}
                    className="vehicle-choice-card"
                    style={{
                      background: isOwned ? 'rgba(59, 130, 246, 0.18)' : 'rgba(245, 158, 11, 0.14)',
                      borderColor: isOwned ? 'rgba(59, 130, 246, 0.6)' : 'rgba(245, 158, 11, 0.55)',
                    }}
                  >
                    <span style={{ fontSize: '3.3rem' }}>{vehicle}</span>
                    <span style={{ fontWeight: 800, fontSize: '1.05rem' }}>{isOwned ? 'Use This' : 'Unlock This'}</span>
                    <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>{isOwned ? '已拥有，可直接切换' : '新载具加入收藏'}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* WHEEL MODAL */}
      {showWheel && (
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.8)', zIndex: 300, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="glass-panel" style={{ padding: '30px', width: '90%', maxWidth: '400px', display: 'flex', flexDirection: 'column', gap: '20px', alignItems: 'center' }}>
            <h2 className="pixel-font" style={{ color: '#fbbf24', fontSize: '1.5rem', textAlign: 'center' }}>Bonus Wheel!</h2>

            <div style={{ margin: '20px 0', position: 'relative' }}>
              <div className="wheel-pointer"></div>
              <div className="wheel" style={{ transform: `rotate(${wheelSpinDeg}deg)` }}></div>
              {wheelReward && (
                <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', fontSize: '2rem', fontWeight: 900, color: '#fff', textShadow: '0 2px 4px rgba(0,0,0,0.5)', background: 'rgba(0,0,0,0.5)', padding: '10px 20px', borderRadius: '20px', animation: 'burn 0.5s infinite alternate' }}>
                  +{wheelReward}
                </div>
              )}
            </div>

            <button
              style={{ padding: '15px 40px', fontSize: '1.5rem', fontWeight: 800, background: 'var(--primary)', color: 'white', border: 'none', borderRadius: '12px', cursor: isSpinning ? 'not-allowed' : 'pointer', opacity: isSpinning ? 0.5 : 1 }}
              onClick={wheelReward ? () => setShowWheel(false) : spinWheel}
              disabled={isSpinning}
            >
              {wheelReward ? 'Collect!' : 'SPIN!'}
            </button>
          </div>
        </div>
      )}

      {/* SETTINGS MODAL */}
      {showSettings && (
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.7)', zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="glass-panel" style={{ padding: '30px', width: '90%', maxWidth: '400px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <h2 className="pixel-font" style={{ textAlign: 'center', color: 'var(--accent)', marginBottom: '10px', fontSize: '1.5rem' }}>Settings</h2>

            <div>
              <div style={{ color: 'var(--text-muted)', marginBottom: '10px', fontSize: '0.9rem', textAlign: 'center', letterSpacing: '1px' }}>OPERATOR</div>
              <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
                {(['+', '-', 'both'] as OpMode[]).map(mode => (
                  <button
                    key={mode}
                    onClick={() => { sounds.playClick(); setOpMode(mode); }}
                    style={{
                      flex: 1, padding: '10px 0', background: opMode === mode ? 'var(--primary)' : 'transparent',
                      border: `1px solid ${opMode === mode ? 'var(--primary)' : 'var(--glass-border)'}`,
                      color: 'white', borderRadius: '8px', cursor: 'pointer', textTransform: 'capitalize', fontWeight: 600
                    }}
                  >
                    {mode === 'both' ? '+ / -' : mode}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div style={{ color: 'var(--text-muted)', marginBottom: '10px', fontSize: '0.9rem', textAlign: 'center', letterSpacing: '1px' }}>MAX RANGE</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', justifyContent: 'center' }}>
                {[10, 20, 50, 100].map(range => (
                  <button
                    key={range}
                    onClick={() => { sounds.playClick(); setMaxRange(range); }}
                    style={{
                      padding: '10px 0', background: maxRange === range ? 'var(--secondary)' : 'transparent',
                      border: `1px solid ${maxRange === range ? 'var(--secondary)' : 'var(--glass-border)'}`,
                      color: 'white', borderRadius: '8px', cursor: 'pointer', fontWeight: 600
                    }}
                  >
                    Up to {range}
                  </button>
                ))}
              </div>
            </div>

            <button
              style={{ padding: '15px', fontSize: '1.2rem', fontWeight: 800, background: 'var(--card-bg)', color: 'white', border: '1px solid var(--glass-border)', borderRadius: '12px', cursor: 'pointer', marginTop: '10px' }}
              onClick={() => { sounds.playClick(); setShowSettings(false); }}
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* ANIMAL COLLECTION MODAL */}
      {showAnimalCollection && (
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.7)', zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="glass-panel" style={{ padding: '30px', width: '90%', maxWidth: '450px', maxHeight: '90vh', display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <h2 className="pixel-font" style={{ textAlign: 'center', color: '#34d399', marginBottom: '10px', fontSize: '1.5rem', flexShrink: 0 }}>Animals</h2>
            <p style={{ textAlign: 'center', color: 'var(--text-muted)', marginTop: '-8px' }}>
              已收集 {unlockedAnimals.length} / {ANIMALS.length}，点击即可佩戴动物徽章
            </p>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '15px', justifyContent: 'center', overflowY: 'auto', paddingBottom: '10px' }}>
              {ANIMALS.map(animal => {
                const isUnlocked = unlockedAnimals.includes(animal);
                const isEquipped = equippedBadge === animal;
                return (
                  <button
                    key={animal}
                    onClick={() => {
                      if (isUnlocked) {
                        sounds.playClick();
                        setEquippedBadge(isEquipped ? null : animal);
                      } else {
                        sounds.playWrong();
                      }
                    }}
                    style={{
                      width: '65px', height: '65px', fontSize: '2rem',
                      background: isEquipped ? 'rgba(16, 185, 129, 0.35)' : 'var(--card-bg)',
                      border: `2px solid ${isEquipped ? '#34d399' : 'var(--glass-border)'}`,
                      borderRadius: '16px', cursor: isUnlocked ? 'pointer' : 'not-allowed',
                      opacity: isUnlocked ? 1 : 0.3,
                      position: 'relative',
                      display: 'flex', alignItems: 'center', justifyContent: 'center'
                    }}
                  >
                    {animal}
                    {isEquipped && <Star size={16} color="#fbbf24" style={{ position: 'absolute', top: '-8px', right: '-8px' }} fill="#fbbf24" />}
                  </button>
                );
              })}
            </div>

            <button
              style={{ padding: '15px', fontSize: '1.2rem', fontWeight: 800, background: 'var(--card-bg)', color: 'white', border: '1px solid var(--glass-border)', borderRadius: '12px', cursor: 'pointer', marginTop: '10px' }}
              onClick={() => { sounds.playClick(); setShowAnimalCollection(false); }}
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* VEHICLE COLLECTION MODAL */}
      {showVehicleCollection && (
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.7)', zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="glass-panel" style={{ padding: '30px', width: '90%', maxWidth: '450px', maxHeight: '90vh', display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <h2 className="pixel-font" style={{ textAlign: 'center', color: '#fbbf24', marginBottom: '10px', fontSize: '1.5rem', flexShrink: 0 }}>Vehicles</h2>
            <p style={{ textAlign: 'center', color: 'var(--text-muted)', marginTop: '-8px' }}>
              已收集 {unlockedVehicles.length} / {VEHICLES.length}，点击即可更换当前载具
            </p>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '15px', justifyContent: 'center', overflowY: 'auto', paddingBottom: '10px' }}>
              {VEHICLES.map(vehicle => {
                const isUnlocked = unlockedVehicles.includes(vehicle);
                const isEquipped = equippedVehicle === vehicle;
                return (
                  <button
                    key={vehicle}
                    onClick={() => {
                      if (isUnlocked) {
                        sounds.playClick();
                        setEquippedVehicle(vehicle);
                      } else {
                        sounds.playWrong();
                      }
                    }}
                    style={{
                      width: '65px', height: '65px', fontSize: '2rem',
                      background: isEquipped ? 'rgba(59, 130, 246, 0.4)' : 'var(--card-bg)',
                      border: `2px solid ${isEquipped ? 'var(--primary)' : 'var(--glass-border)'}`,
                      borderRadius: '16px', cursor: isUnlocked ? 'pointer' : 'not-allowed',
                      opacity: isUnlocked ? 1 : 0.3,
                      position: 'relative',
                      display: 'flex', alignItems: 'center', justifyContent: 'center'
                    }}
                  >
                    {vehicle}
                    {isEquipped && <Star size={16} color="#fbbf24" style={{ position: 'absolute', top: '-8px', right: '-8px' }} fill="#fbbf24" />}
                  </button>
                )
              })}
            </div>

            <button
              style={{ padding: '15px', fontSize: '1.2rem', fontWeight: 800, background: 'var(--card-bg)', color: 'white', border: '1px solid var(--glass-border)', borderRadius: '12px', cursor: 'pointer', marginTop: '10px' }}
              onClick={() => { sounds.playClick(); setShowVehicleCollection(false); }}
            >
              Close
            </button>
          </div>
        </div>
      )}

    </div>
  );
};

export default App;
