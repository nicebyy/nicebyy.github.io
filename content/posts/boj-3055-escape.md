---
title: "[BOJ 3055] 탈출 - Java / Kotlin (너비 우선 탐색 BFS & 동시 시뮬레이션)"
date: "2021-11-07"
category: "PS/BOJ"
tags: ["BOJ","BFS","너비우선탐색","시뮬레이션","그래프","Java","Kotlin"]
summary: "매 분마다 물이 먼저 번진 뒤 고슴도치가 이동 가능한 인접 칸으로 피신하며 비버의 굴로 탈출하는 최단 시간 2중 BFS 풀이"
---

## 1. 문제 개요 및 조건 분석

| 항목 | 내용 |
| :--- | :--- |
| **문제 이름** | 탈출 (백준 3055번 / 골드 4) |
| **플랫폼 / 난이도** | 백준 (골드 4, 3055번) |
| **문제 링크** | [백준 3055번](https://www.acmicpc.net/problem/3055) |
| **제한 사항** | 시간 제한 1초, 메모리 제한 128MB |
| **입력 조건** | $R, C \le 50$, 고슴도치(`S`), 비버 굴(`D`), 물(`*`), 돌(`X`), 빈 곳(`.`) |
| **핵심 규칙** | 매 분 물이 먼저 인접 빈 칸으로 번지고, 고슴도치는 물이 찰 예정인 칸으로 이동 불가. 비버 굴까지의 최소 이동 시간(불가능 시 `KAKTUS`) |

---

## 2. 접근 아이디어: 너비 우선 탐색(BFS) 동시 시뮬레이션

### 물 번짐 우선의 원칙
- 문제의 핵심 조건: **"고슴도치는 물이 찰 예정인 칸으로 이동할 수 없다."**
- 따라서 각 턴마다 **물이 먼저 1칸씩 번진 뒤, 고슴도치가 이동**해야 합니다.
- 큐 2개(`waterQ`, `hedgeQ`)를 두고 턴 단위(레벨 단위)로 BFS를 교대로 수행합니다.

---

## 3. 풀이 코드 (Java / Kotlin)

### Java (Stream API)

```java
import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.util.ArrayDeque;
import java.util.Queue;
import java.util.StringTokenizer;
import java.util.stream.IntStream;

public class Main {
    static int r, c;
    static char[][] map;
    static final Queue<int[]> waterQ = new ArrayDeque<>();
    static final Queue<int[]> hedgeQ = new ArrayDeque<>();
    static boolean[][] visited;
    static final int[] dx = {1, -1, 0, 0};
    static final int[] dy = {0, 0, 1, -1};

    public static void main(String[] args) throws IOException {
        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));
        StringTokenizer st = new StringTokenizer(br.readLine());

        r = Integer.parseInt(st.nextToken());
        c = Integer.parseInt(st.nextToken());

        map = new char[r][c];
        visited = new boolean[r][c];

        for (int i = 0; i < r; i++) {
            String line = br.readLine().trim();
            final int row = i;
            IntStream.range(0, c).forEach(col -> {
                map[row][col] = line.charAt(col);
                if (map[row][col] == '*') {
                    waterQ.offer(new int[]{row, col});
                } else if (map[row][col] == 'S') {
                    hedgeQ.offer(new int[]{row, col, 0});
                    visited[row][col] = true;
                }
            });
        }

        int result = bfs();
        System.out.println(result == -1 ? "KAKTUS" : result);
    }

    static int bfs() {
        while (!hedgeQ.isEmpty()) {
            // 1. 물 먼저 1턴 확산
            int waterSize = waterQ.size();
            for (int i = 0; i < waterSize; i++) {
                int[] cur = waterQ.poll();
                for (int d = 0; d < 4; d++) {
                    int nx = cur[0] + dx[d];
                    int ny = cur[1] + dy[d];
                    if (nx >= 0 && nx < r && ny >= 0 && ny < c && map[nx][ny] == '.') {
                        map[nx][ny] = '*';
                        waterQ.offer(new int[]{nx, ny});
                    }
                }
            }

            // 2. 고슴도치 1턴 이동
            int hedgeSize = hedgeQ.size();
            for (int i = 0; i < hedgeSize; i++) {
                int[] cur = hedgeQ.poll();
                int x = cur[0], y = cur[1], time = cur[2];

                for (int d = 0; d < 4; d++) {
                    int nx = x + dx[d];
                    int ny = y + dy[d];

                    if (nx >= 0 && nx < r && ny >= 0 && ny < c) {
                        if (map[nx][ny] == 'D') {
                            return time + 1; // 비버의 굴 도착!
                        }
                        if (map[nx][ny] == '.' && !visited[nx][ny]) {
                            visited[nx][ny] = true;
                            hedgeQ.offer(new int[]{nx, ny, time + 1});
                        }
                    }
                }
            }
        }

        return -1; // 도달 불가
    }
}
```

### Kotlin

```kotlin
import java.io.BufferedReader
import java.io.InputStreamReader
import java.util.StringTokenizer

data class Pos(val x: Int, val y: Int, val time: Int = 0)

fun main() {
    val br = BufferedReader(InputStreamReader(System.`in`))
    val st = StringTokenizer(br.readLine())
    val r = st.nextToken().toInt()
    val c = st.nextToken().toInt()

    val map = Array(r) { CharArray(c) }
    val visited = Array(r) { BooleanArray(c) }
    val waterQ = ArrayDeque<Pos>()
    val hedgeQ = ArrayDeque<Pos>()

    for (i in 0 until r) {
        val line = br.readLine().trim()
        for (j in 0 until c) {
            map[i][j] = line[j]
            when (map[i][j]) {
                '*' -> waterQ.addLast(Pos(i, j))
                'S' -> {
                    hedgeQ.addLast(Pos(i, j, 0))
                    visited[i][j] = true
                }
            }
        }
    }

    val dx = intArrayOf(1, -1, 0, 0)
    val dy = intArrayOf(0, 0, 1, -1)

    fun bfs(): Int {
        while (hedgeQ.isNotEmpty()) {
            repeat(waterQ.size) {
                val cur = waterQ.removeFirst()
                for (d in 0 until 4) {
                    val nx = cur.x + dx[d]
                    val ny = cur.y + dy[d]
                    if (nx in 0 until r && ny in 0 until c && map[nx][ny] == '.') {
                        map[nx][ny] = '*'
                        waterQ.addLast(Pos(nx, ny))
                    }
                }
            }

            repeat(hedgeQ.size) {
                val cur = hedgeQ.removeFirst()
                for (d in 0 until 4) {
                    val nx = cur.x + dx[d]
                    val ny = cur.y + dy[d]
                    if (nx in 0 until r && ny in 0 until c) {
                        if (map[nx][ny] == 'D') return cur.time + 1
                        if (map[nx][ny] == '.' && !visited[nx][ny]) {
                            visited[nx][ny] = true
                            hedgeQ.addLast(Pos(nx, ny, cur.time + 1))
                        }
                    }
                }
            }
        }
        return -1
    }

    val result = bfs()
    println(if (result == -1) "KAKTUS" else result)
}
```

---

## 4. 복잡도 분석

- **시간 복잡도**: $O(R \times C)$ — 격자의 각 칸은 물 큐와 고슴도치 큐에 최대 1회씩만 들어가므로 $50 \times 50 = 2,500$ 연산으로 0.05초 이내 완료.
- **공간 복잡도**: $O(R \times C)$ — 맵 및 방문 배열.

---

## 5. 채점 결과 및 통과 인증

![채점 결과](/images/posts/boj-3055-escape/result.png)
