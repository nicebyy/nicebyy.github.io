---
title: "[BOJ 5719] 거의 최단 경로 - Java / Kotlin (다익스트라 & 역추적 간선 삭제)"
date: "2021-10-02"
category: "PS/BOJ"
tags: ["BOJ","다익스트라","최단경로","역추적","BFS","Java","Kotlin"]
summary: "다익스트라로 시작점에서 도착점까지의 최단경로를 구한 뒤, 도착점에서 역방향 BFS를 수행하여 최단경로에 사용된 모든 간선을 삭제하고 다익스트라를 재실행하는 풀이"
---

## 1. 문제 개요 및 조건 분석

| 항목 | 내용 |
| :--- | :--- |
| **문제 이름** | 거의 최단 경로 (백준 5719번 / 플래티넘 5) |
| **플랫폼 / 난이도** | 백준 (플래티넘 5, 5719번) |
| **문제 링크** | [백준 5719번](https://www.acmicpc.net/problem/5719) |
| **제한 사항** | 시간 제한 1초, 메모리 제한 256MB |
| **입력 조건** | 장소 수 $N \le 500$, 도로 수 $M \le 10,000$, 시작점 $S$, 도착점 $D$ |
| **핵심 규칙** | 최단 경로에 포함되는 모든 간선을 완전히 제외했을 때, 새롭게 나오는 **거의 최단 경로의 길이** 구하기 (없으면 -1) |

---

## 2. 접근 아이디어: 다익스트라 2회 & 역방향 BFS 간선 제거

### ⚠️ 최단경로가 여러 개일 수 있음
- 시작점 $S$에서 도착점 $D$까지의 최단경로가 단 1개가 아니라 여러 개일 수 있습니다.
- 따라서 **최단경로에 사용된 '모든' 간선들을 모조리 제거**해야 합니다.

### 3단계 해결 알고리즘
1. **1차 다익스트라**: $S$에서 모든 정점으로의 최단거리 `dist[]`를 구하고, 각 정점으로 들어오는 최단경로 역방향 간선 목록(`parent[v]`)을 기록합니다.
2. **역방향 BFS 간선 삭제**:
   - 도착점 $D$부터 시작하여 $dist[u] + cost == dist[v]$를 만족하는 모든 간선 $(u, v)$를 삭제(차단) 마킹합니다.
   - 큐를 이용해 거슬러 올라가며 중복 방문을 방지합니다.
3. **2차 다익스트라**: 삭제된 간선을 제외하고 다시 다익스트라를 돌려 새로운 최단거리를 구합니다.

---

## 3. 풀이 코드 (Java / Kotlin)

### Java (Stream API)

```java
import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.PriorityQueue;
import java.util.Queue;
import java.util.StringTokenizer;
import java.util.stream.Collectors;
import java.util.stream.IntStream;

public class Main {
    static class Edge {
        int to, cost;

        Edge(int to, int cost) {
            this.to = to;
            this.cost = cost;
        }
    }

    static int n, m, s, d;
    static List<List<Edge>> adj;
    static List<List<Integer>> parent;
    static boolean[][] isRemoved;
    static int[] dist;
    static final int INF = 1_000_000_000;

    public static void main(String[] args) throws IOException {
        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));
        StringBuilder sb = new StringBuilder();

        while (true) {
            String line = br.readLine();
            if (line == null || line.trim().isEmpty()) continue;
            StringTokenizer st = new StringTokenizer(line);
            n = Integer.parseInt(st.nextToken());
            m = Integer.parseInt(st.nextToken());
            if (n == 0 && m == 0) break;

            st = new StringTokenizer(br.readLine());
            s = Integer.parseInt(st.nextToken());
            d = Integer.parseInt(st.nextToken());

            adj = IntStream.range(0, n)
                    .mapToObj(i -> new ArrayList<Edge>())
                    .collect(Collectors.toList());
            parent = IntStream.range(0, n)
                    .mapToObj(i -> new ArrayList<Integer>())
                    .collect(Collectors.toList());
            isRemoved = new boolean[n][n];

            for (int i = 0; i < m; i++) {
                st = new StringTokenizer(br.readLine());
                int u = Integer.parseInt(st.nextToken());
                int v = Integer.parseInt(st.nextToken());
                int p = Integer.parseInt(st.nextToken());
                adj.get(u).add(new Edge(v, p));
            }

            // 1. 1차 다익스트라
            dijkstra();

            // 2. 최단 경로 간선들 역추적 삭제
            removeShortestEdges(d);

            // 3. 2차 다익스트라
            dijkstra();

            sb.append(dist[d] == INF ? -1 : dist[d]).append("\n");
        }

        System.out.print(sb);
    }

    static void dijkstra() {
        dist = new int[n];
        Arrays.fill(dist, INF);
        dist[s] = 0;

        PriorityQueue<Edge> pq = new PriorityQueue<>(Comparator.comparingInt(e -> e.cost));
        pq.offer(new Edge(s, 0));

        while (!pq.isEmpty()) {
            Edge cur = pq.poll();
            if (cur.cost > dist[cur.to]) continue;

            for (Edge next : adj.get(cur.to)) {
                if (isRemoved[cur.to][next.to]) continue; // 삭제된 간선 제외

                if (dist[next.to] > dist[cur.to] + next.cost) {
                    dist[next.to] = dist[cur.to] + next.cost;
                    parent.get(next.to).clear();
                    parent.get(next.to).add(cur.to);
                    pq.offer(new Edge(next.to, dist[next.to]));
                } else if (dist[next.to] == dist[cur.to] + next.cost) {
                    parent.get(next.to).add(cur.to); // 동일한 최단거리 부모 추가
                }
            }
        }
    }

    static void removeShortestEdges(int dest) {
        Queue<Integer> q = new ArrayDeque<>();
        boolean[] visited = new boolean[n];
        q.offer(dest);
        visited[dest] = true;

        while (!q.isEmpty()) {
            int cur = q.poll();
            for (int prev : parent.get(cur)) {
                isRemoved[prev][cur] = true; // 간선 차단
                if (!visited[prev]) {
                    visited[prev] = true;
                    q.offer(prev);
                }
            }
        }
    }
}
```

### Kotlin

```kotlin
import java.io.BufferedReader
import java.io.InputStreamReader
import java.util.PriorityQueue
import java.util.StringTokenizer

data class Edge(val to: Int, val cost: Int) : Comparable<Edge> {
    override fun compareTo(other: Edge): Int = cost.compareTo(other.cost)
}

fun main() {
    val br = BufferedReader(InputStreamReader(System.`in`))
    val sb = StringBuilder()
    val inf = 1_000_000_000

    while (true) {
        val line = br.readLine() ?: break
        if (line.trim().isEmpty()) continue

        var st = StringTokenizer(line)
        val n = st.nextToken().toInt()
        val m = st.nextToken().toInt()
        if (n == 0 && m == 0) break

        st = StringTokenizer(br.readLine())
        val s = st.nextToken().toInt()
        val d = st.nextToken().toInt()

        val adj = Array(n) { mutableListOf<Edge>() }
        val parent = Array(n) { mutableListOf<Int>() }
        val isRemoved = Array(n) { BooleanArray(n) }

        repeat(m) {
            st = StringTokenizer(br.readLine())
            val u = st.nextToken().toInt()
            val v = st.nextToken().toInt()
            val p = st.nextToken().toInt()
            adj[u].add(Edge(v, p))
        }

        val dist = IntArray(n)

        fun dijkstra() {
            dist.fill(inf)
            dist[s] = 0
            val pq = PriorityQueue<Edge>()
            pq.offer(Edge(s, 0))

            while (pq.isNotEmpty()) {
                val cur = pq.poll()
                if (cur.cost > dist[cur.to]) continue

                for (next in adj[cur.to]) {
                    if (isRemoved[cur.to][next.to]) continue

                    val nextCost = dist[cur.to] + next.cost
                    if (dist[next.to] > nextCost) {
                        dist[next.to] = nextCost
                        parent[next.to].clear()
                        parent[next.to].add(cur.to)
                        pq.offer(Edge(next.to, nextCost))
                    } else if (dist[next.to] == nextCost) {
                        parent[next.to].add(cur.to)
                    }
                }
            }
        }

        fun removeShortestEdges(dest: Int) {
            val q = ArrayDeque<Int>()
            val visited = BooleanArray(n)
            q.addLast(dest)
            visited[dest] = true

            while (q.isNotEmpty()) {
                val cur = q.removeFirst()
                for (prev in parent[cur]) {
                    isRemoved[prev][cur] = true
                    if (!visited[prev]) {
                        visited[prev] = true
                        q.addLast(prev)
                    }
                }
            }
        }

        dijkstra()
        removeShortestEdges(d)
        dijkstra()

        sb.append(if (dist[d] == inf) -1 else dist[d]).append('\n')
    }

    print(sb)
}
```

---

## 4. 복잡도 분석

- **시간 복잡도**: $O(M \log N)$ — 다익스트라 2회 및 역방향 BFS $O(M)$. $N \le 500, M \le 10,000$으로 0.25초 이내에 완료.
- **공간 복잡도**: $O(N^2 + M)$ — 인접 리스트 및 간선 제거 2차원 배열.

---

## 5. 채점 결과 및 통과 인증

![채점 결과](/images/posts/boj-5719-almost-shortest-path/result.png)
