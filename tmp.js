function permutations(string) {
	const n = string.length
	const str = Array.from(string)
	function next() {
		let j = n - 2
		while (j != -1 && str[j] >= str[j + 1]) {
			j--
		}
		if (j == -1) {
			return false
		}
		let k = n - 1
		while (str[j] >= str[k]) {
			k--
		}
		;[str[j], str[k]] = [str[k], str[j]]
		let l = j + 1
		let r = n - 1
		while (l < r) {
			[str[l], str[r]] = [str[r], str[l]]
			l++
			r--
		}
		return true
	}
	const ans = [str.join('')]
	while (next()) {
		ans.push(str.join(''))
	}
	return ans
}

console.log(permutations('aabb'))
