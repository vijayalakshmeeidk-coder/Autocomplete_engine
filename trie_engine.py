class TrieNode:

    def __init__(self):
        self.children = {}
        self.words = []


class AutocompleteEngine:

    def __init__(self):
        self.root = TrieNode()
        self.total_words = 0

    def insert(self, item):

        word = item["word"].lower()

        node = self.root

        for char in word:

            if char not in node.children:
                node.children[char] = TrieNode()

            node = node.children[char]

        node.words.append(item)

        self.total_words += 1

    def search(self, prefix, language):

        prefix = prefix.lower()

        node = self.root

        operations = 0

        for char in prefix:

            operations += 1

            if char not in node.children:

                return [], operations

            node = node.children[char]

        results = []

        stack = [node]

        while stack:

            current = stack.pop()

            operations += 1

            for item in current.words:

                if item["language"] == language:
                    results.append(item)

            for child in current.children.values():
                stack.append(child)

        results.sort(
            key=lambda item: item["popularity"],
            reverse=True
        )

        return results[:10], operations
