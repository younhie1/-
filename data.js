/*
 * AI·에듀테크 활용 약속 — 5트랙 미니 앨범 공방 데이터
 * 근거: 서울특별시교육청 「AI·에듀테크 공교육 도입 및 활용 가이드라인」(v1.0) 발췌본
 *       (5대 핵심 가치 15쪽, 초등학교 활용 전·중·후 '핵심가치 스스로 확인하기' 40~41쪽)
 */
(function () {
  "use strict";

  window.ALBUM_DATA = {
    // ── 여기(data.js)만 고치면 앱 전체 내용이 바뀝니다 ──
    schoolName: "대광초등학교",
    appTitle: "AI, 이렇게 사용할래요!",
    conceptTitle: "나만의 5트랙 미니 앨범 공방",
    sourceBanner:
      "이 앱은 서울특별시교육청 「AI·에듀테크 공교육 도입 및 활용 가이드라인」을 바탕으로 만들었습니다.",
    sourceNote: "서울특별시교육청 「AI·에듀테크 공교육 도입 및 활용 가이드라인」 바탕",
    // 교표 그림 (실제 학교 교표이므로 생성형 AI 표시 없음)
    emblem: {
      label: "교표",
      image: "images/school_emblem.png",
      aiGenerated: false
    },
    badgeCreditText: "배지 그림: 생성형 AI로 제작",
    background: {
      image: "images/album_board_bg.jpg",
      creditText: ""
    },
    pledgeMessage:
      "나는 대광초등학교 학생으로서 AI·에듀테크를 활용하며 5대 핵심 가치와 15가지 약속을 지킬 것을 다짐합니다.",
    tracks: [
      {
        id: "agency",
        num: "01",
        title: "주도성",
        subtitle: "먼저 생각하고 확인하기",
        color: {
          bg: "#FFE8E8",
          bgSoft: "#FFF4F4",
          accent: "#FF6B6B",
          accentDark: "#B93838",
          ink: "#5C1B1B",
          vinyl: "#E05252",
          border: "#FFB3B3"
        },
        icon: "compass",
        badgeImage: "images/badge_agency.png",
        badgeAiGenerated: true,
        comic: {
          aiGenerated: true,
          creditText: "그림·목소리: 생성형 AI로 제작",
          durationMs: 6000,
          panels: [
            {
              image: "images/comic_agency_1.jpg",
              audio: "audio/comic_agency_1.wav",
              speaker: "하은",
              line: "태블릿으로 궁금한 내용을 찾아볼까?",
              bubblePos: "center-down"
            },
            {
              image: "images/comic_agency_2.jpg",
              audio: "audio/comic_agency_2.wav",
              speaker: "하은",
              line: "오! 이 내용을 그대로 옮겨 적어야지.",
              bubblePos: "center-down"
            },
            {
              image: "images/comic_agency_3.jpg",
              audio: "audio/comic_agency_3.wav",
              speaker: "선생님",
              line: "정말 맞는지 책으로 확인해 볼까?",
              bubblePos: "left-to-right"
            },
            {
              image: "images/comic_agency_4.jpg",
              audio: "audio/comic_agency_4.wav",
              speaker: "하은",
              line: "책이랑 비교해 확인하니 딱 알겠다!",
              bubblePos: "left-down"
            }
          ]
        },
        mission: {
          mode: "order",
          title: "할 일 순서 맞히기",
          screenLabel: "AI 학습 활동 계획 보드",
          situation: "과학 시간, 태블릿과 AI로 '계절별 별자리'를 조사하려고 해요.",
          instruction: "바른 배움 순서가 되도록 카드를 1번부터 5번까지 차례로 눌러요.",
          hint: "도구를 켜기 전에 먼저 생각하고, 찾은 뒤에는 꼭 확인했는지 살펴봐요.",
          takeaway: "도구를 쓰기 전에 스스로 먼저 생각하고, 찾은 정보를 책이나 선생님께 확인한 뒤 학습 기록으로 내 성장을 돌아볼 수 있어요.",
          items: [
            { id: "o3", order: 3, emoji: "📚", text: "찾은 내용이 맞는지 교과서나 선생님께 확인해요." },
            { id: "o1", order: 1, emoji: "✏️", text: "궁금한 점을 공책에 먼저 떠올려 적어요." },
            { id: "o5", order: 5, emoji: "📈", text: "학습 기록을 보며 내가 자란 점을 살펴봐요." },
            { id: "o2", order: 2, emoji: "📱", text: "태블릿·AI로 필요한 내용을 찾아봐요." },
            { id: "o4", order: 4, emoji: "📝", text: "내 말로 정리해 발표 공책에 옮겨 적어요." }
          ]
        },
        definition: "도구에 맡기지 않고 스스로 생각하며 판단하는 힘입니다.",
        definitionCite: "15쪽",
        stages: [
          {
            phase: "활용 전",
            cite: "활용 전·40쪽",
            text: "도구를 쓰기 전에 스스로 먼저 생각하는 시간을 갖겠습니다."
          },
          {
            phase: "활용 중",
            cite: "활용 중·40쪽",
            text: "찾은 정보가 맞는지 책이나 선생님께 다시 확인하겠습니다."
          },
          {
            phase: "활용 후",
            cite: "활용 후·41쪽",
            text: "플랫폼의 학습 기록이 나의 성장 과정을 보여주는지 확인하겠습니다."
          }
        ],
        promises: [
          {
            id: "a1",
            text: "도구를 쓰기 전에 스스로 먼저 생각하는 시간을 갖겠습니다.",
            short: "도구를 쓰기 전에 스스로 먼저 생각하기",
            cite: "활용 전·40쪽"
          },
          {
            id: "a2",
            text: "찾은 정보가 맞는지 책이나 선생님께 다시 확인하겠습니다.",
            short: "찾은 정보를 책이나 선생님께 확인하기",
            cite: "활용 중·40쪽"
          },
          {
            id: "a3",
            text: "플랫폼의 학습 기록이 나의 성장 과정을 보여주는지 확인하겠습니다.",
            short: "학습 기록으로 나의 성장 과정 확인하기",
            cite: "활용 후·41쪽"
          }
        ]
      },
      {
        id: "purpose",
        num: "02",
        title: "합목적성",
        subtitle: "배움의 목적에 맞게 쓰기",
        color: {
          bg: "#FFF4D1",
          bgSoft: "#FFF9E8",
          accent: "#FFB81C",
          accentDark: "#A46F00",
          ink: "#4F3600",
          vinyl: "#E09E0B",
          border: "#FFD97A"
        },
        icon: "target",
        badgeImage: "images/badge_purpose.png",
        badgeAiGenerated: true,
        comic: {
          aiGenerated: true,
          creditText: "그림·목소리: 생성형 AI로 제작",
          durationMs: 6000,
          panels: [
            {
              image: "images/comic_purpose_1.jpg",
              audio: "audio/comic_purpose_1.wav",
              speaker: "하은",
              line: "오늘 수업에 맞게 태블릿을 써야지.",
              bubblePos: "center-down"
            },
            {
              image: "images/comic_purpose_2.jpg",
              audio: "audio/comic_purpose_2.wav",
              speaker: "하은",
              line: "잠깐만 재미있는 게임 좀 해 볼까?",
              bubblePos: "center-down"
            },
            {
              image: "images/comic_purpose_3.jpg",
              audio: "audio/comic_purpose_3.wav",
              speaker: "선생님",
              line: "오늘 공부 목표에 맞게 써 볼까?",
              bubblePos: "left-to-right"
            },
            {
              image: "images/comic_purpose_4.jpg",
              audio: "audio/comic_purpose_4.wav",
              speaker: "하은",
              line: "맞아요! 수업 자료만 집중해 볼게요!",
              bubblePos: "left-down"
            }
          ]
        },
        mission: null,
        definition: "내 배움과 성장에 도움이 될 때 알맞게 쓰는 것입니다.",
        definitionCite: "15쪽",
        stages: [
          {
            phase: "활용 전",
            cite: "활용 전·40쪽",
            text: "디벗과 학습 도구는 수업 목적으로만 사용하겠습니다."
          },
          {
            phase: "활용 중",
            cite: "활용 중·40쪽",
            text: "단순한 재미가 아니라 학습 목표에 맞게 잘 활용하겠습니다."
          },
          {
            phase: "활용 후",
            cite: "활용 후·41쪽",
            text: "학습 목적 없이 무분별하게 쓰지 않도록 주의하겠습니다."
          }
        ],
        promises: [
          {
            id: "p1",
            text: "디벗과 학습 도구는 수업 목적으로만 사용하겠습니다.",
            short: "수업 목적으로만 학습 도구 사용하기",
            cite: "활용 전·40쪽"
          },
          {
            id: "p2",
            text: "단순한 재미가 아니라 학습 목표에 맞게 잘 활용하겠습니다.",
            short: "학습 목표에 맞게 잘 활용하기",
            cite: "활용 중·40쪽"
          },
          {
            id: "p3",
            text: "학습 목적 없이 무분별하게 쓰지 않도록 주의하겠습니다.",
            short: "목적 없이 무분별하게 쓰지 않기",
            cite: "활용 후·41쪽"
          }
        ]
      },
      {
        id: "inclusion",
        num: "03",
        title: "포용성",
        subtitle: "함께 돕고 존중하며 성장하기",
        color: {
          bg: "#D7F8EE",
          bgSoft: "#ECFCF7",
          accent: "#1BC59B",
          accentDark: "#0E7A5F",
          ink: "#094435",
          vinyl: "#16A682",
          border: "#8AE5CE"
        },
        icon: "hands",
        badgeImage: "images/badge_inclusion.png",
        badgeAiGenerated: true,
        comic: {
          aiGenerated: true,
          creditText: "그림·목소리: 생성형 AI로 제작",
          durationMs: 6000,
          panels: [
            {
              image: "images/comic_inclusion_1.jpg",
              audio: "audio/comic_inclusion_1.wav",
              speaker: "하은",
              line: "이제 태블릿으로 같이 활동을 해 보자!",
              bubblePos: "left-down"
            },
            {
              image: "images/comic_inclusion_2.jpg",
              audio: "audio/comic_inclusion_2.wav",
              speaker: "하은",
              line: "난 먼저 다 해야지. 얼른 해 보자.",
              bubblePos: "left-down"
            },
            {
              image: "images/comic_inclusion_3.jpg",
              audio: "audio/comic_inclusion_3.wav",
              speaker: "민준",
              line: "어떡해, 다음 화면이 안 넘어가…",
              bubblePos: "right-down"
            },
            {
              image: "images/comic_inclusion_4.jpg",
              audio: "audio/comic_inclusion_4.wav",
              speaker: "하은",
              line: "내가 도와줄게! 같이 해 보자!",
              bubblePos: "left-down"
            }
          ]
        },
        mission: null,
        definition: "친구 모두가 함께 참여하고 배울 수 있게 배려하는 것입니다.",
        definitionCite: "15쪽",
        stages: [
          {
            phase: "활용 전",
            cite: "활용 전·40쪽",
            text: "선생님, 친구와 협력하며 함께 배우는 자세를 준비하겠습니다."
          },
          {
            phase: "활용 중",
            cite: "활용 중·40쪽",
            text: "기기 사용을 어려워하는 친구가 있으면 함께 도와주겠습니다."
          },
          {
            phase: "활용 후",
            cite: "활용 후·41쪽",
            text: "나 혼자만이 아니라 친구들과 함께 성장하도록 노력하겠습니다."
          }
        ],
        promises: [
          {
            id: "i1",
            text: "선생님, 친구와 협력하며 함께 배우는 자세를 준비하겠습니다.",
            short: "선생님·친구와 협력하며 배우기",
            cite: "활용 전·40쪽"
          },
          {
            id: "i2",
            text: "기기 사용을 어려워하는 친구가 있으면 함께 도와주겠습니다.",
            short: "어려워하는 친구 함께 도와주기",
            cite: "활용 중·40쪽"
          },
          {
            id: "i3",
            text: "나 혼자만이 아니라 친구들과 함께 성장하도록 노력하겠습니다.",
            short: "친구들과 함께 성장하기",
            cite: "활용 후·41쪽"
          }
        ]
      },
      {
        id: "safety",
        num: "04",
        title: "안전성",
        subtitle: "개인정보와 안전 지키기",
        color: {
          bg: "#DCEFFF",
          bgSoft: "#EEF7FF",
          accent: "#2F9BFF",
          accentDark: "#155EAD",
          ink: "#0D3561",
          vinyl: "#207FD9",
          border: "#92CBFF"
        },
        icon: "shield",
        badgeImage: "images/badge_safety.png",
        badgeAiGenerated: true,
        comic: {
          aiGenerated: true,
          creditText: "그림·목소리: 생성형 AI로 제작",
          durationMs: 6000,
          panels: [
            {
              image: "images/comic_safety_1.jpg",
              audio: "audio/comic_safety_1.wav",
              speaker: "하은",
              line: "새 학습 화면을 한번 열어 볼까?",
              bubblePos: "center-down"
            },
            {
              image: "images/comic_safety_2.jpg",
              audio: "audio/comic_safety_2.wav",
              speaker: "하은",
              line: "여기 이름이랑 번호를 그냥 적을까?",
              bubblePos: "center-down"
            },
            {
              image: "images/comic_safety_3.jpg",
              audio: "audio/comic_safety_3.wav",
              speaker: "선생님",
              line: "잠깐! 개인정보는 함부로 적지 마.",
              bubblePos: "left-to-right"
            },
            {
              image: "images/comic_safety_4.jpg",
              audio: "audio/comic_safety_4.wav",
              speaker: "하은",
              line: "내 정보는 꼭 지킬게요. 고맙습니다!",
              bubblePos: "left-down"
            }
          ]
        },
        mission: null,
        definition: "내 몸과 마음, 소중한 개인정보를 안전하게 지키는 것입니다.",
        definitionCite: "15쪽",
        stages: [
          {
            phase: "활용 전",
            cite: "활용 전·40쪽",
            text: "이름·주소·전화번호 같은 개인정보와 계정 정보를 함부로 알리거나 입력하지 않도록 지키겠습니다."
          },
          {
            phase: "활용 중",
            cite: "활용 중·40쪽",
            text: "수업 중 디벗으로 수업과 관계없는 게임·영상·SNS를 보지 않도록 조심하겠습니다."
          },
          {
            phase: "활용 후",
            cite: "활용 후·41쪽",
            text: "불편하거나 이상한 콘텐츠를 보면 선생님이나 부모님께 바로 이야기하겠습니다."
          }
        ],
        promises: [
          {
            id: "s1",
            text: "이름·주소·전화번호 같은 개인정보와 계정 정보를 함부로 알리거나 입력하지 않도록 지키겠습니다.",
            short: "개인정보·계정 정보 소중히 지키기",
            cite: "활용 전·40쪽"
          },
          {
            id: "s2",
            text: "수업 중 디벗으로 수업과 관계없는 게임·영상·SNS를 보지 않도록 조심하겠습니다.",
            short: "수업 외 게임·영상·SNS 보지 않기",
            cite: "활용 중·40쪽"
          },
          {
            id: "s3",
            text: "불편하거나 이상한 콘텐츠를 보면 선생님이나 부모님께 바로 이야기하겠습니다.",
            short: "이상한 콘텐츠는 어른께 바로 알리기",
            cite: "활용 후·41쪽"
          }
        ]
      },
      {
        id: "transparency",
        num: "05",
        title: "투명성",
        subtitle: "도움받은 부분 정직하게 밝히기",
        color: {
          bg: "#ECE5FF",
          bgSoft: "#F5F1FF",
          accent: "#8C63FF",
          accentDark: "#5832C4",
          ink: "#2E1969",
          vinyl: "#744AE6",
          border: "#C3AEFF"
        },
        icon: "lens",
        badgeImage: "images/badge_transparency.png",
        badgeAiGenerated: true,
        comic: {
          aiGenerated: true,
          creditText: "그림·목소리: 생성형 AI로 제작",
          durationMs: 6000,
          panels: [
            {
              image: "images/comic_transparency_1.jpg",
              audio: "audio/comic_transparency_1.wav",
              speaker: "하은",
              line: "태블릿 자료로 발표 공책을 꾸며야지!",
              bubblePos: "center-down"
            },
            {
              image: "images/comic_transparency_2.jpg",
              audio: "audio/comic_transparency_2.wav",
              speaker: "하은",
              line: "출처는 안 적고 그냥 완성이라 할까?",
              bubblePos: "center-down"
            },
            {
              image: "images/comic_transparency_3.jpg",
              audio: "audio/comic_transparency_3.wav",
              speaker: "민준",
              line: "어디서 가져온 자료인지 적어 두면?",
              bubblePos: "left-to-right"
            },
            {
              image: "images/comic_transparency_4.jpg",
              audio: "audio/comic_transparency_4.wav",
              speaker: "하은",
              line: "맞아! 자료 출처를 꼭 표시해야지!",
              bubblePos: "left-down"
            }
          ]
        },
        mission: null,
        definition: "자료와 기술의 쓰임을 솔직히 밝혀 서로 믿는 것입니다.",
        definitionCite: "15쪽",
        stages: [
          {
            phase: "활용 전",
            cite: "활용 전·40쪽",
            text: "시작하기 전에 선생님께 디벗과 학습 도구 활용 허용 범위를 먼저 안내받겠습니다."
          },
          {
            phase: "활용 중",
            cite: "활용 중·40쪽",
            text: "결과물을 만들 때 가져온 자료의 출처를 정직하게 밝히고 표시하겠습니다."
          },
          {
            phase: "활용 후",
            cite: "활용 후·41쪽",
            text: "가져온 자료의 출처와 내가 스스로 생각한 부분을 구분하여 밝히겠습니다."
          }
        ],
        promises: [
          {
            id: "t1",
            text: "시작하기 전에 선생님께 디벗과 학습 도구 활용 허용 범위를 먼저 안내받겠습니다.",
            short: "허용 범위를 선생님께 먼저 안내받기",
            cite: "활용 전·40쪽"
          },
          {
            id: "t2",
            text: "결과물을 만들 때 가져온 자료의 출처를 정직하게 밝히고 표시하겠습니다.",
            short: "가져온 자료의 출처 밝히고 표시하기",
            cite: "활용 중·40쪽"
          },
          {
            id: "t3",
            text: "가져온 자료의 출처와 내가 스스로 생각한 부분을 구분하여 밝히겠습니다.",
            short: "자료 출처와 내 생각 구분해 밝히기",
            cite: "활용 후·41쪽"
          }
        ]
      }
    ]
  };
})();
